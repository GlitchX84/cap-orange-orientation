(function () {
  "strict";

  const config = window.CAP_ORANGE_SUPABASE_CONFIG || {};
  let client = null;
  let team = null;
  let route = null;

  function init() {
    if (!config.url || !config.publishableKey || !window.supabase) return false;
    client = window.supabase.createClient(config.url, config.publishableKey);
    return true;
  }

  async function join(courseCode, teamName, teamNumber) {
    if (!client) init();
    if (!client) throw new Error("Supabase n’est pas configuré.");
    const code = String(courseCode || "").trim().toUpperCase();
    const name = String(teamName || "").trim();
    const number = Number(teamNumber);
    if (!code || !name || ![1, 2, 3, 4].includes(number)) {
      throw new Error("Renseignez le code, le nom de l’équipe et son numéro.");
    }

    const { data: course, error: courseError } = await client
      .from("courses")
      .select("id,name,start_name,finish_name")
      .eq("code", code)
      .maybeSingle();
    if (courseError) throw courseError;
    if (!course) throw new Error("Code de course inconnu.");

    const { data: existing, error: existingError } = await client
      .from("teams")
      .select("*")
      .eq("course_id", course.id)
      .eq("team_number", number)
      .maybeSingle();
    if (existingError) throw existingError;

    if (existing) {
      if (existing.name !== name) {
        const { error: renameError } = await client
          .from("teams")
          .update({ name })
          .eq("id", existing.id);
        if (renameError) throw renameError;
        existing.name = name;
      }
      team = existing;
    } else {
      const { data: created, error: createError } = await client
        .from("teams")
        .insert({ course_id: course.id, team_number: number, name, completed_checkpoint_ids: [] })
        .select("*")
        .single();
      if (createError) throw createError;
      team = created;
    }

    const { data: routeRows, error: routeError } = await client
      .from("team_routes")
      .select("position,checkpoint_id,checkpoints(id,title,question,answers,correct_answer,lat,lng,radius)")
      .eq("team_id", team.id)
      .order("position");
    if (routeError) throw routeError;

    route = [];
    for (const row of routeRows || []) {
      let variant = null;
      const { data: variantRow, error: variantError } = await client
        .from("question_variants")
        .select("question,answers,correct_answer")
        .eq("checkpoint_id", row.checkpoint_id)
        .eq("team_number", number)
        .maybeSingle();
      if (!variantError) variant = variantRow;

      route.push({
        id: row.checkpoints.id,
        title: row.checkpoints.title,
        question: variant?.question || row.checkpoints.question,
        answers: variant?.answers || row.checkpoints.answers,
        correct: variant?.correct_answer ?? row.checkpoints.correct_answer,
        lat: row.checkpoints.lat,
        lng: row.checkpoints.lng,
        radius: row.checkpoints.radius,
      });
    }

    return {
      course,
      team,
      route,
      completed: team.completed_checkpoint_ids || [],
    };
  }

  async function saveProgress(completedIds, answerResults) {
    if (!team) return false;
    const { error } = await client
      .from("teams")
      .update({
        completed_checkpoint_ids: completedIds,
        answer_results: answerResults || [],
      })
      .eq("id", team.id);
    if (error) throw error;
    team.completed_checkpoint_ids = completedIds;
    return true;
  }

  async function saveFinalStats(stats) {
    if (!team) return false;
    const { error } = await client
      .from("teams")
      .update({
        started_at: stats.startedAt,
        finished_at: stats.finishedAt,
        distance_meters: stats.distanceMeters,
        speed_kmh: stats.speedKmh,
        answer_results: stats.answerResults,
      })
      .eq("id", team.id);
    if (error) throw error;
    team.started_at = stats.startedAt;
    team.finished_at = stats.finishedAt;
    team.distance_meters = stats.distanceMeters;
    team.speed_kmh = stats.speedKmh;
    team.answer_results = stats.answerResults;
    return true;
  }

  window.CapOrangeBackend = {
    init,
    join,
    saveProgress,
    saveFinalStats,
    getTeam: () => team,
    getRoute: () => route,
  };
})();
