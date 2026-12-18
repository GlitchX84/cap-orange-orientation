create extension if not exists pgcrypto;

create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  name text not null,
  start_name text not null,
  finish_name text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.checkpoints (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null,
  question text not null,
  answers jsonb not null,
  correct_answer integer not null,
  lat double precision not null,
  lng double precision not null,
  radius integer not null default 50
);

create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  team_number integer not null check (team_number between 1 and 4),
  name text not null,
  completed_checkpoint_ids jsonb not null default '[]'::jsonb,
  started_at timestamptz,
  finished_at timestamptz,
  distance_meters integer not null default 0,
  speed_kmh double precision not null default 0,
  answer_results jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  unique (course_id, team_number)
);

alter table public.teams
  add column if not exists started_at timestamptz,
  add column if not exists finished_at timestamptz,
  add column if not exists distance_meters integer not null default 0,
  add column if not exists speed_kmh double precision not null default 0,
  add column if not exists answer_results jsonb not null default '[]'::jsonb;

create table if not exists public.team_routes (
  team_id uuid not null references public.teams(id) on delete cascade,
  checkpoint_id uuid not null references public.checkpoints(id) on delete cascade,
  position integer not null,
  primary key (team_id, checkpoint_id),
  unique (team_id, position)
);

create table if not exists public.question_variants (
  id uuid primary key default gen_random_uuid(),
  checkpoint_id uuid not null references public.checkpoints(id) on delete cascade,
  team_number integer not null check (team_number between 1 and 4),
  question text not null,
  answers jsonb not null,
  correct_answer integer not null,
  unique (checkpoint_id, team_number)
);

alter table public.courses enable row level security;
alter table public.checkpoints enable row level security;
alter table public.teams enable row level security;
alter table public.team_routes enable row level security;
alter table public.question_variants enable row level security;

drop policy if exists "Course visible by code" on public.courses;
create policy "Course visible by code" on public.courses
  for select to anon using (true);

drop policy if exists "Checkpoints visible" on public.checkpoints;
create policy "Checkpoints visible" on public.checkpoints
  for select to anon using (true);

drop policy if exists "Teams can join" on public.teams;
create policy "Teams can join" on public.teams
  for insert to anon with check (true);

drop policy if exists "Teams can read" on public.teams;
create policy "Teams can read" on public.teams
  for select to anon using (true);

drop policy if exists "Teams can update progress" on public.teams;
create policy "Teams can update progress" on public.teams
  for update to anon using (true) with check (true);

drop policy if exists "Routes visible" on public.team_routes;
create policy "Routes visible" on public.team_routes
  for select to anon using (true);

drop policy if exists "Routes created" on public.team_routes;
create policy "Routes created" on public.team_routes
  for insert to anon with check (true);

drop policy if exists "Question variants visible" on public.question_variants;
create policy "Question variants visible" on public.question_variants
  for select to anon using (true);

insert into public.courses (code, name, start_name, finish_name)
values (
  'ORANGE84',
  'Course d’orientation d’Orange',
  'Rugby Club Orangeois — avenue de Nogent',
  'Rugby Club Orangeois — avenue de Nogent'
)
on conflict (code) do update set
  name = excluded.name,
  start_name = excluded.start_name,
  finish_name = excluded.finish_name;

do $$
declare
  course_id uuid;
  theatre_id uuid;
  cathedral_id uuid;
  rimbaud_id uuid;
  mairie_id uuid;
  museum_id uuid;
  church_id uuid;
  colline_id uuid;
  arc_id uuid;
  team_id uuid;
  team_number integer;
  i integer;
  route_ids uuid[];
begin
  select c.id into course_id from public.courses c where c.code = 'ORANGE84';

  delete from public.checkpoints cp where cp.course_id = course_id;

  insert into public.checkpoints (course_id,title,question,answers,correct_answer,lat,lng,radius)
  values (course_id,'Le théâtre antique','Depuis quelle année le théâtre antique d’Orange est-il inscrit au patrimoine mondial de l’UNESCO ?','["1975","1981","1994","2007"]'::jsonb,2,44.13605,4.80854,65)
  returning id into theatre_id;

  insert into public.checkpoints (course_id,title,question,answers,correct_answer,lat,lng,radius)
  values (course_id,'La cathédrale Notre-Dame','Quel est le nom complet de la cathédrale d’Orange ?','["Saint-Florent","Notre-Dame-de-Nazareth","Saint-Eutrope","Saint-Ruf"]'::jsonb,1,44.13778,4.80719,55)
  returning id into cathedral_id;

  insert into public.checkpoints (course_id,title,question,answers,correct_answer,lat,lng,radius)
  values (course_id,'La statue de Raimbaut d’Orange','Quel art pratiquait Raimbaut d’Orange au Moyen Âge ?','["La poésie des troubadours","La peinture de fresques","La sculpture sur pierre","La musique d’orgue"]'::jsonb,0,44.13703,4.80673,45)
  returning id into rimbaud_id;

  insert into public.checkpoints (course_id,title,question,answers,correct_answer,lat,lng,radius)
  values (course_id,'La mairie d’Orange','Quel acte officiel peut-on notamment célébrer à la mairie ?','["Un mariage civil","Un baptême religieux","Une remise de diplôme","Une cérémonie militaire"]'::jsonb,0,44.13720,4.80900,45)
  returning id into mairie_id;

  insert into public.checkpoints (course_id,title,question,answers,correct_answer,lat,lng,radius)
  values (course_id,'Le musée d’Art et d’Histoire','Quelle civilisation est particulièrement présente dans les collections du musée d’Orange ?','["La civilisation romaine","La civilisation viking","La civilisation aztèque","La civilisation japonaise"]'::jsonb,0,44.13593,4.80702,45)
  returning id into museum_id;

  insert into public.checkpoints (course_id,title,question,answers,correct_answer,lat,lng,radius)
  values (course_id,'L’église Saint-Florent','À quel saint l’église Saint-Florent d’Orange est-elle dédiée ?','["Saint Florent","Saint Eutrope","Saint Ruf","Saint Vincent"]'::jsonb,0,44.13845,4.80955,45)
  returning id into church_id;

  insert into public.checkpoints (course_id,title,question,answers,correct_answer,lat,lng,radius)
  values (course_id,'La colline Saint-Eutrope','Quel monument antique domine la ville depuis la colline Saint-Eutrope ?','["Le théâtre antique","L’arc de triomphe","Les arènes","Un aqueduc"]'::jsonb,0,44.13459,4.81163,75)
  returning id into colline_id;

  insert into public.checkpoints (course_id,title,question,answers,correct_answer,lat,lng,radius)
  values (course_id,'L’arc de triomphe','À quelle époque l’arc de triomphe d’Orange a-t-il été érigé ?','["À l’époque romaine","Au Moyen Âge","À la Renaissance","Au XIXe siècle"]'::jsonb,0,44.14071,4.81204,65)
  returning id into arc_id;

  for team_number in 1..4 loop
    insert into public.teams(course_id,team_number,name,completed_checkpoint_ids)
    values (
      course_id,
      team_number,
      'Équipe ' || team_number,
      '[]'::jsonb
    )
    on conflict (course_id,team_number) do update set team_number = excluded.team_number
    returning id into team_id;

    delete from public.team_routes tr where tr.team_id = team_id;
    if team_number = 1 then
      route_ids := array[theatre_id,cathedral_id,rimbaud_id,mairie_id,museum_id,church_id,colline_id,arc_id];
    elsif team_number = 2 then
      route_ids := array[cathedral_id,rimbaud_id,mairie_id,arc_id,theatre_id,museum_id,church_id,colline_id];
    elsif team_number = 3 then
      route_ids := array[museum_id,church_id,theatre_id,colline_id,cathedral_id,arc_id,rimbaud_id,mairie_id];
    else
      route_ids := array[mairie_id,arc_id,museum_id,theatre_id,rimbaud_id,colline_id,cathedral_id,church_id];
    end if;
    for i in 1..array_length(route_ids,1) loop
      insert into public.team_routes(team_id,checkpoint_id,position)
      values (team_id,route_ids[i],i);
    end loop;
  end loop;
end $$;

do $$
declare
  cp record;
  team_number integer;
  variant_question text;
  variant_answers jsonb;
  variant_correct integer;
begin
  delete from public.question_variants;

  for cp in select * from public.checkpoints loop
    for team_number in 1..4 loop
      case cp.title
        when 'Le théâtre antique' then
          if team_number = 1 then
            variant_question := 'Quel peuple antique a construit le théâtre d’Orange ?';
            variant_answers := '["Les Romains","Les Gaulois","Les Grecs","Les Vikings"]'::jsonb;
            variant_correct := 0;
          elsif team_number = 2 then
            variant_question := 'Quel grand événement culturel se déroule encore au théâtre antique ?';
            variant_answers := '["Les Chorégies","Le Tour de France","Le carnaval","La fête des vendanges"]'::jsonb;
            variant_correct := 0;
          elsif team_number = 3 then
            variant_question := 'À quelle époque le théâtre antique est-il principalement lié ?';
            variant_answers := '["À l’époque romaine","Au Moyen Âge","À la Renaissance","Au XXe siècle"]'::jsonb;
            variant_correct := 0;
          else
            variant_question := 'Quel domaine met en valeur le théâtre antique d’Orange ?';
            variant_answers := '["Le patrimoine et les spectacles","La marine","La chimie","L’aviation"]'::jsonb;
            variant_correct := 0;
          end if;
        when 'La cathédrale Notre-Dame' then
          if team_number = 1 then
            variant_question := 'Quel nom complète celui de Notre-Dame pour désigner la cathédrale d’Orange ?';
            variant_answers := '["Notre-Dame-de-Nazareth","Notre-Dame-des-Neiges","Notre-Dame-du-Lac","Notre-Dame-de-France"]'::jsonb;
            variant_correct := 0;
          elsif team_number = 2 then
            variant_question := 'Dans quel domaine religieux la cathédrale est-elle utilisée ?';
            variant_answers := '["Les offices catholiques","Les compétitions sportives","Les concerts rock","Les cours de sciences"]'::jsonb;
            variant_correct := 0;
          elsif team_number = 3 then
            variant_question := 'Comment appelle-t-on le chef religieux responsable d’une cathédrale ?';
            variant_answers := '["L’évêque","Le maire","Le préfet","Le directeur d’école"]'::jsonb;
            variant_correct := 0;
          else
            variant_question := 'Quel élément caractérise une cathédrale ?';
            variant_answers := '["Elle est le siège d’un évêque","Elle est toujours un musée","Elle est toujours neuve","Elle est un stade"]'::jsonb;
            variant_correct := 0;
          end if;
        when 'La statue de Raimbaut d’Orange' then
          if team_number = 1 then
            variant_question := 'Quel métier littéraire est associé à Raimbaut d’Orange ?';
            variant_answers := '["Troubadour","Journaliste moderne","Romancier du XXe siècle","Historien contemporain"]'::jsonb;
            variant_correct := 0;
          elsif team_number = 2 then
            variant_question := 'Dans quelle région Raimbaut d’Orange vivait-il principalement ?';
            variant_answers := '["En Provence","En Bretagne","En Alsace","En Corse"]'::jsonb;
            variant_correct := 0;
          elsif team_number = 3 then
            variant_question := 'À quelle période Raimbaut d’Orange a-t-il vécu ?';
            variant_answers := '["Au Moyen Âge","À l’Antiquité gauloise","À l’époque moderne","Au XXIe siècle"]'::jsonb;
            variant_correct := 0;
          else
            variant_question := 'Quel genre de texte les troubadours de Provence composaient-ils ?';
            variant_answers := '["Des poèmes chantés","Des modes d’emploi","Des factures","Des horaires"]'::jsonb;
            variant_correct := 0;
          end if;
        when 'La mairie d’Orange' then
          if team_number = 1 then
            variant_question := 'Quel service public représente les habitants d’une commune ?';
            variant_answers := '["La mairie","Le tribunal maritime","Le musée national","La gare"]'::jsonb;
            variant_correct := 0;
          elsif team_number = 2 then
            variant_question := 'Quel acte peut être célébré légalement à la mairie d’Orange ?';
            variant_answers := '["Un mariage civil","Un match de rugby","Une expo scolaire","Un concert classique"]'::jsonb;
            variant_correct := 0;
          elsif team_number = 3 then
            variant_question := 'Qui dirige une commune française comme Orange ?';
            variant_answers := '["Le maire","Le préfet régional","Le député européen","Le recteur"]'::jsonb;
            variant_correct := 0;
          else
            variant_question := 'Dans quel domaine la mairie prend-elle des décisions locales ?';
            variant_answers := '["La vie quotidienne de la commune","La politique spatiale","La diplomatie internationale","Le commandement militaire"]'::jsonb;
            variant_correct := 0;
          end if;
        when 'Le musée d’Art et d’Histoire' then
          if team_number = 1 then
            variant_question := 'Quel patrimoine antique est présenté dans le musée d’Orange ?';
            variant_answers := '["Le patrimoine romain","Le patrimoine naval breton","Le patrimoine industriel japonais","Le patrimoine préhistorique polaire"]'::jsonb;
            variant_correct := 0;
          elsif team_number = 2 then
            variant_question := 'Quel type d’objets peut-on découvrir dans un musée d’histoire ?';
            variant_answers := '["Des vestiges et œuvres du passé","Des satellites neufs","Des moteurs d’avion en vol","Des terrains agricoles"]'::jsonb;
            variant_correct := 0;
          elsif team_number = 3 then
            variant_question := 'À quelle civilisation appartient une grande partie du patrimoine d’Orange ?';
            variant_answers := '["À la civilisation romaine","À la civilisation aztèque","À la civilisation maya","À la civilisation chinoise ancienne"]'::jsonb;
            variant_correct := 0;
          else
            variant_question := 'Quel est le but principal d’un musée ?';
            variant_answers := '["Conserver et présenter le patrimoine","Produire des voitures","Cultiver des céréales","Régler la circulation"]'::jsonb;
            variant_correct := 0;
          end if;
        when 'L’église Saint-Florent' then
          if team_number = 1 then
            variant_question := 'À quel saint l’église Saint-Florent est-elle dédiée ?';
            variant_answers := '["Saint Florent","Saint Eutrope","Saint Ruf","Saint Vincent"]'::jsonb;
            variant_correct := 0;
          elsif team_number = 2 then
            variant_question := 'Quel type de bâtiment est une église ?';
            variant_answers := '["Un lieu de culte chrétien","Un tribunal sportif","Une mairie de village","Un lieu commercial"]'::jsonb;
            variant_correct := 0;
          elsif team_number = 3 then
            variant_question := 'Quel chef religieux célèbre les offices dans une église catholique ?';
            variant_answers := '["Un prêtre","Un pilote","Un juge","Un professeur"]'::jsonb;
            variant_correct := 0;
          else
            variant_question := 'Comment appelle-t-on une assemblée réunie pour prier dans une église ?';
            variant_answers := '["Une messe ou un office","Une séance de sport","Une réunion syndicale","Une visite médicale"]'::jsonb;
            variant_correct := 0;
          end if;
        when 'La colline Saint-Eutrope' then
          if team_number = 1 then
            variant_question := 'Quel monument antique peut-on observer depuis la colline Saint-Eutrope ?';
            variant_answers := '["Le théâtre antique","L’hôtel de ville","Le musée moderne","Le stade"]'::jsonb;
            variant_correct := 0;
          elsif team_number = 2 then
            variant_question := 'Depuis une colline, quel avantage offre la vue sur la ville ?';
            variant_answers := '["Une perspective en hauteur","Une vitesse plus rapide","Une meilleure réception radio","Un abri sous terre"]'::jsonb;
            variant_correct := 0;
          elsif team_number = 3 then
            variant_question := 'Quel élément naturel caractérise Saint-Eutrope ?';
            variant_answers := '["Une hauteur de terrain","Une plage","Une rivière artificielle","Un désert"]'::jsonb;
            variant_correct := 0;
          else
            variant_question := 'Quel point de repère aide à s’orienter depuis une colline ?';
            variant_answers := '["La vue sur les monuments","La couleur du téléphone","Le nom d’un message","Le niveau de batterie"]'::jsonb;
            variant_correct := 0;
          end if;
        when 'L’arc de triomphe' then
          if team_number = 1 then
            variant_question := 'À quelle civilisation appartient l’arc de triomphe d’Orange ?';
            variant_answers := '["À la civilisation romaine","À la civilisation celtique","À la civilisation vikings","À la civilisation chinoise"]'::jsonb;
            variant_correct := 0;
          elsif team_number = 2 then
            variant_question := 'Quel bâtiment romain célèbre les victoires à travers un passage monumental ?';
            variant_answers := '["Un arc de triomphe","Un réfrigérateur","Un pont en bois moderne","Un immeuble récent"]'::jsonb;
            variant_correct := 0;
          elsif team_number = 3 then
            variant_question := 'Dans quelle ville se trouve l’arc de triomphe étudié ici ?';
            variant_answers := '["À Orange","À Lyon","À Lille","À Brest"]'::jsonb;
            variant_correct := 0;
          else
            variant_question := 'Quel type de monument est un arc de triomphe ?';
            variant_answers := '["Un monument commémoratif","Un appareil de transport","Une ferme","Une école"]'::jsonb;
            variant_correct := 0;
          end if;
        else
          variant_question := cp.question;
          variant_answers := cp.answers;
          variant_correct := cp.correct_answer;
      end case;

      insert into public.question_variants(checkpoint_id,team_number,question,answers,correct_answer)
      values (cp.id,team_number,variant_question,variant_answers,variant_correct)
      on conflict (checkpoint_id,team_number) do update set
        question = excluded.question,
        answers = excluded.answers,
        correct_answer = excluded.correct_answer;
    end loop;
  end loop;
end $$;
