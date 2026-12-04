-- 0005: Idempotent seed of existing 22 courses and structured modules

DO $$
DECLARE
  v_course_id uuid;
BEGIN
  INSERT INTO public.courses (
    title, slug, short_description, full_description, category,
    duration, eligibility, skill_level, course_image, technologies,
    learning_outcomes, featured, status, display_order
  ) VALUES (
    'Java FullStack Development', 'java-fullstack-development', 'Core Java, JDBC, JSP/Servlet, Spring Boot, SQL & Frontend.', 'Connects Core & Advance Java fundamentals with Spring backend services, relational databases, and modern frontend UIs.', 'FullStack Development',
    NULL, 'College students & graduates (track fit confirmed during counselling)', 'Beginner to Intermediate', '/images/courses/java-fullstack-development.svg', ARRAY['Core Java', 'Spring Boot', 'REST APIs', 'SQL / RDBMS', 'HTML / CSS / JS', 'Git']::text[],
    '{"objectives":["Build multi-layered Java web backends cleanly.","Design normalized relational schemas and REST APIs.","Connect responsive UIs to backend Java services."],"skills":["Java Backend Architecture","RESTful API Design","Database Integration","Full-Stack Debugging"]}'::jsonb, true, 'published', 1
  ) ON CONFLICT (slug) DO NOTHING;

  SELECT id INTO v_course_id FROM public.courses WHERE slug = 'java-fullstack-development';
  IF v_course_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.course_modules WHERE course_id = v_course_id) THEN
    INSERT INTO public.course_modules (course_id, module_title, module_description, lecture_topics, projects, display_order) VALUES
      (v_course_id, 'Java FullStack Development: Core Java Foundations', 'Structured module covering core concepts, guided labs, and practical builds.', '["Environment setup, Git workflow, and Core Java core concepts","Build multi-layered Java web backends cleanly.","Hands-on exercises covering Core Java & Spring Boot"]'::jsonb, '{"assignment":"Core Java fundamentals & debugging drill","items":["Java FullStack Development starter console/module milestone"]}'::jsonb, 1),
      (v_course_id, 'Applied Spring Boot & Core Architecture', 'Structured module covering core concepts, guided labs, and practical builds.', '["Structured workflows with Spring Boot and REST APIs","Design normalized relational schemas and REST APIs.","Practical skill focus: Java Backend Architecture & RESTful API Design"]'::jsonb, '{"assignment":"Spring Boot multi-component lab implementation","items":["Interactive Spring Boot intermediate build"]}'::jsonb, 2),
      (v_course_id, 'Integration Across Core Java, Spring Boot, REST APIs', 'Structured module covering core concepts, guided labs, and practical builds.', '["Connecting REST APIs, SQL / RDBMS, HTML / CSS / JS, Git end-to-end cleanly","Connect responsive UIs to backend Java services.","Applying Database Integration in realistic scenarios"]'::jsonb, '{"assignment":"Java FullStack Development integration & code-review lab","items":["Integrated Core Java + Spring Boot project sprint"]}'::jsonb, 3),
      (v_course_id, 'Java FullStack Development Capstone & Interview Readiness', 'Structured module covering core concepts, guided labs, and practical builds.', '["End-to-end capstone showcasing Java Backend Architecture, RESTful API Design, Database Integration, Full-Stack Debugging","Repository cleanup, README documentation & architecture walkthrough","Mock technical Q&A covering Core Java, Spring Boot, REST APIs decisions"]'::jsonb, '{"assignment":"Full-Stack Debugging review & technical Q&A prep","items":["Java FullStack Development Production Capstone Build"]}'::jsonb, 4);
  END IF;

  INSERT INTO public.courses (
    title, slug, short_description, full_description, category,
    duration, eligibility, skill_level, course_image, technologies,
    learning_outcomes, featured, status, display_order
  ) VALUES (
    'PHP FullStack Development', 'php-fullstack-development', 'PHP, Laravel Framework, MySQL & Modern Frontend.', 'Practical server-side web engineering with PHP, MVC patterns, MySQL databases, and responsive UI integration.', 'FullStack Development',
    NULL, 'College students & graduates (track fit confirmed during counselling)', 'Beginner to Intermediate', '/images/courses/php-fullstack-development.svg', ARRAY['PHP', 'MVC / Laravel', 'MySQL / RDBMS', 'HTML5 & CSS3', 'JavaScript', 'Git']::text[],
    '{"objectives":["Build structured MVC applications in PHP.","Implement secure database operations and user flows.","Connect dynamic server views with clean frontend code."],"skills":["Server-Side PHP Engineering","Relational Data Handling","MVC Structure","Frontend Integration"]}'::jsonb, false, 'published', 2
  ) ON CONFLICT (slug) DO NOTHING;

  SELECT id INTO v_course_id FROM public.courses WHERE slug = 'php-fullstack-development';
  IF v_course_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.course_modules WHERE course_id = v_course_id) THEN
    INSERT INTO public.course_modules (course_id, module_title, module_description, lecture_topics, projects, display_order) VALUES
      (v_course_id, 'PHP FullStack Development: PHP Foundations', 'Structured module covering core concepts, guided labs, and practical builds.', '["Environment setup, Git workflow, and PHP core concepts","Build structured MVC applications in PHP.","Hands-on exercises covering PHP & MVC / Laravel"]'::jsonb, '{"assignment":"PHP fundamentals & debugging drill","items":["PHP FullStack Development starter console/module milestone"]}'::jsonb, 1),
      (v_course_id, 'Applied MVC / Laravel & Core Architecture', 'Structured module covering core concepts, guided labs, and practical builds.', '["Structured workflows with MVC / Laravel and MySQL / RDBMS","Implement secure database operations and user flows.","Practical skill focus: Server-Side PHP Engineering & Relational Data Handling"]'::jsonb, '{"assignment":"MVC / Laravel multi-component lab implementation","items":["Interactive MVC / Laravel intermediate build"]}'::jsonb, 2),
      (v_course_id, 'Integration Across PHP, MVC / Laravel, MySQL / RDBMS', 'Structured module covering core concepts, guided labs, and practical builds.', '["Connecting MySQL / RDBMS, HTML5 & CSS3, JavaScript, Git end-to-end cleanly","Connect dynamic server views with clean frontend code.","Applying MVC Structure in realistic scenarios"]'::jsonb, '{"assignment":"PHP FullStack Development integration & code-review lab","items":["Integrated PHP + MVC / Laravel project sprint"]}'::jsonb, 3),
      (v_course_id, 'PHP FullStack Development Capstone & Interview Readiness', 'Structured module covering core concepts, guided labs, and practical builds.', '["End-to-end capstone showcasing Server-Side PHP Engineering, Relational Data Handling, MVC Structure, Frontend Integration","Repository cleanup, README documentation & architecture walkthrough","Mock technical Q&A covering PHP, MVC / Laravel, MySQL / RDBMS decisions"]'::jsonb, '{"assignment":"Frontend Integration review & technical Q&A prep","items":["PHP FullStack Development Production Capstone Build"]}'::jsonb, 4);
  END IF;

  INSERT INTO public.courses (
    title, slug, short_description, full_description, category,
    duration, eligibility, skill_level, course_image, technologies,
    learning_outcomes, featured, status, display_order
  ) VALUES (
    'Python FullStack Development', 'python-fullstack-development', 'Python Fundamentals, Django Framework, SQL & Frontend.', 'Turns Python basics into complete web products using Django/REST backends, relational databases, and responsive interfaces.', 'FullStack Development',
    NULL, 'College students & graduates (track fit confirmed during counselling)', 'Beginner to Intermediate', '/images/courses/python-fullstack-development.svg', ARRAY['Python', 'Django / REST', 'PostgreSQL / SQL', 'HTML / CSS / JS', 'Git']::text[],
    '{"objectives":["Structure scalable Python web backends cleanly.","Build ORM models, REST APIs, and validation workflows.","Integrate frontend interfaces with Python APIs."],"skills":["Python Backend Engineering","ORM & API Modeling","Full-Stack Integration","Testing Basics"]}'::jsonb, true, 'published', 3
  ) ON CONFLICT (slug) DO NOTHING;

  SELECT id INTO v_course_id FROM public.courses WHERE slug = 'python-fullstack-development';
  IF v_course_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.course_modules WHERE course_id = v_course_id) THEN
    INSERT INTO public.course_modules (course_id, module_title, module_description, lecture_topics, projects, display_order) VALUES
      (v_course_id, 'Python FullStack Development: Python Foundations', 'Structured module covering core concepts, guided labs, and practical builds.', '["Environment setup, Git workflow, and Python core concepts","Structure scalable Python web backends cleanly.","Hands-on exercises covering Python & Django / REST"]'::jsonb, '{"assignment":"Python fundamentals & debugging drill","items":["Python FullStack Development starter console/module milestone"]}'::jsonb, 1),
      (v_course_id, 'Applied Django / REST & Core Architecture', 'Structured module covering core concepts, guided labs, and practical builds.', '["Structured workflows with Django / REST and PostgreSQL / SQL","Build ORM models, REST APIs, and validation workflows.","Practical skill focus: Python Backend Engineering & ORM & API Modeling"]'::jsonb, '{"assignment":"Django / REST multi-component lab implementation","items":["Interactive Django / REST intermediate build"]}'::jsonb, 2),
      (v_course_id, 'Integration Across Python, Django / REST, PostgreSQL / SQL', 'Structured module covering core concepts, guided labs, and practical builds.', '["Connecting PostgreSQL / SQL, HTML / CSS / JS, Git end-to-end cleanly","Integrate frontend interfaces with Python APIs.","Applying Full-Stack Integration in realistic scenarios"]'::jsonb, '{"assignment":"Python FullStack Development integration & code-review lab","items":["Integrated Python + Django / REST project sprint"]}'::jsonb, 3),
      (v_course_id, 'Python FullStack Development Capstone & Interview Readiness', 'Structured module covering core concepts, guided labs, and practical builds.', '["End-to-end capstone showcasing Python Backend Engineering, ORM & API Modeling, Full-Stack Integration, Testing Basics","Repository cleanup, README documentation & architecture walkthrough","Mock technical Q&A covering Python, Django / REST, PostgreSQL / SQL decisions"]'::jsonb, '{"assignment":"Testing Basics review & technical Q&A prep","items":["Python FullStack Development Production Capstone Build"]}'::jsonb, 4);
  END IF;

  INSERT INTO public.courses (
    title, slug, short_description, full_description, category,
    duration, eligibility, skill_level, course_image, technologies,
    learning_outcomes, featured, status, display_order
  ) VALUES (
    '.NET FullStack Development', 'dotnet-fullstack-development', 'C#, ASP.NET MVC, SQL Server, HTML, CSS & JS.', 'Enterprise full-stack training across C#, ASP.NET architecture, SQL Server persistence, and modern web UIs.', 'FullStack Development',
    NULL, 'College students & graduates (track fit confirmed during counselling)', 'Beginner to Intermediate', '/images/courses/dotnet-fullstack-development.svg', ARRAY['C#', 'ASP.NET Core / MVC', 'SQL Server / RDBMS', 'HTML / CSS / JS', 'Git']::text[],
    '{"objectives":["Write strongly typed C# and ASP.NET services.","Connect backend layers with SQL Server databases.","Deliver responsive full-stack web interfaces."],"skills":["C# & .NET Architecture","Enterprise Web APIs","SQL Server Persistence","Structured Debugging"]}'::jsonb, false, 'published', 4
  ) ON CONFLICT (slug) DO NOTHING;

  SELECT id INTO v_course_id FROM public.courses WHERE slug = 'dotnet-fullstack-development';
  IF v_course_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.course_modules WHERE course_id = v_course_id) THEN
    INSERT INTO public.course_modules (course_id, module_title, module_description, lecture_topics, projects, display_order) VALUES
      (v_course_id, '.NET FullStack Development: C# Foundations', 'Structured module covering core concepts, guided labs, and practical builds.', '["Environment setup, Git workflow, and C# core concepts","Write strongly typed C# and ASP.NET services.","Hands-on exercises covering C# & ASP.NET Core / MVC"]'::jsonb, '{"assignment":"C# fundamentals & debugging drill","items":[".NET FullStack Development starter console/module milestone"]}'::jsonb, 1),
      (v_course_id, 'Applied ASP.NET Core / MVC & Core Architecture', 'Structured module covering core concepts, guided labs, and practical builds.', '["Structured workflows with ASP.NET Core / MVC and SQL Server / RDBMS","Connect backend layers with SQL Server databases.","Practical skill focus: C# & .NET Architecture & Enterprise Web APIs"]'::jsonb, '{"assignment":"ASP.NET Core / MVC multi-component lab implementation","items":["Interactive ASP.NET Core / MVC intermediate build"]}'::jsonb, 2),
      (v_course_id, 'Integration Across C#, ASP.NET Core / MVC, SQL Server / RDBMS', 'Structured module covering core concepts, guided labs, and practical builds.', '["Connecting SQL Server / RDBMS, HTML / CSS / JS, Git end-to-end cleanly","Deliver responsive full-stack web interfaces.","Applying SQL Server Persistence in realistic scenarios"]'::jsonb, '{"assignment":".NET FullStack Development integration & code-review lab","items":["Integrated C# + ASP.NET Core / MVC project sprint"]}'::jsonb, 3),
      (v_course_id, '.NET FullStack Development Capstone & Interview Readiness', 'Structured module covering core concepts, guided labs, and practical builds.', '["End-to-end capstone showcasing C# & .NET Architecture, Enterprise Web APIs, SQL Server Persistence, Structured Debugging","Repository cleanup, README documentation & architecture walkthrough","Mock technical Q&A covering C#, ASP.NET Core / MVC, SQL Server / RDBMS decisions"]'::jsonb, '{"assignment":"Structured Debugging review & technical Q&A prep","items":[".NET FullStack Development Production Capstone Build"]}'::jsonb, 4);
  END IF;

  INSERT INTO public.courses (
    title, slug, short_description, full_description, category,
    duration, eligibility, skill_level, course_image, technologies,
    learning_outcomes, featured, status, display_order
  ) VALUES (
    'MEAN Stack Development', 'mean-stack-development', 'MongoDB, Express.js, Angular & Node.js FullStack.', 'Unified TypeScript and JavaScript development combining Angular SPAs with Node.js APIs and MongoDB.', 'FullStack Development',
    NULL, 'College students & graduates (track fit confirmed during counselling)', 'Beginner to Intermediate', '/images/courses/mean-stack-development.svg', ARRAY['MongoDB', 'Express.js', 'Angular', 'Node.js', 'TypeScript', 'REST APIs']::text[],
    '{"objectives":["Build modular single-page apps in Angular.","Develop REST APIs using Node.js and Express.js.","Model and query NoSQL data in MongoDB."],"skills":["TypeScript FullStack","Angular Architecture","Node & Express APIs","MongoDB Modeling"]}'::jsonb, false, 'published', 5
  ) ON CONFLICT (slug) DO NOTHING;

  SELECT id INTO v_course_id FROM public.courses WHERE slug = 'mean-stack-development';
  IF v_course_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.course_modules WHERE course_id = v_course_id) THEN
    INSERT INTO public.course_modules (course_id, module_title, module_description, lecture_topics, projects, display_order) VALUES
      (v_course_id, 'MEAN Stack Development: MongoDB Foundations', 'Structured module covering core concepts, guided labs, and practical builds.', '["Environment setup, Git workflow, and MongoDB core concepts","Build modular single-page apps in Angular.","Hands-on exercises covering MongoDB & Express.js"]'::jsonb, '{"assignment":"MongoDB fundamentals & debugging drill","items":["MEAN Stack Development starter console/module milestone"]}'::jsonb, 1),
      (v_course_id, 'Applied Express.js & Core Architecture', 'Structured module covering core concepts, guided labs, and practical builds.', '["Structured workflows with Express.js and Angular","Develop REST APIs using Node.js and Express.js.","Practical skill focus: TypeScript FullStack & Angular Architecture"]'::jsonb, '{"assignment":"Express.js multi-component lab implementation","items":["Interactive Express.js intermediate build"]}'::jsonb, 2),
      (v_course_id, 'Integration Across MongoDB, Express.js, Angular', 'Structured module covering core concepts, guided labs, and practical builds.', '["Connecting Angular, Node.js, TypeScript, REST APIs end-to-end cleanly","Model and query NoSQL data in MongoDB.","Applying Node & Express APIs in realistic scenarios"]'::jsonb, '{"assignment":"MEAN Stack Development integration & code-review lab","items":["Integrated MongoDB + Express.js project sprint"]}'::jsonb, 3),
      (v_course_id, 'MEAN Stack Development Capstone & Interview Readiness', 'Structured module covering core concepts, guided labs, and practical builds.', '["End-to-end capstone showcasing TypeScript FullStack, Angular Architecture, Node & Express APIs, MongoDB Modeling","Repository cleanup, README documentation & architecture walkthrough","Mock technical Q&A covering MongoDB, Express.js, Angular decisions"]'::jsonb, '{"assignment":"MongoDB Modeling review & technical Q&A prep","items":["MEAN Stack Development Production Capstone Build"]}'::jsonb, 4);
  END IF;

  INSERT INTO public.courses (
    title, slug, short_description, full_description, category,
    duration, eligibility, skill_level, course_image, technologies,
    learning_outcomes, featured, status, display_order
  ) VALUES (
    'MERN Stack Development', 'mern-stack-development', 'MongoDB, Express.js, React.js & Node.js Projects.', 'Hands-on JavaScript engineering combining interactive React UIs with Node.js/Express backends and MongoDB.', 'FullStack Development',
    NULL, 'College students & graduates (track fit confirmed during counselling)', 'Beginner to Intermediate', '/images/courses/mern-stack-development.svg', ARRAY['MongoDB', 'Express.js', 'React.js', 'Node.js', 'JavaScript (ES6+)', 'Git']::text[],
    '{"objectives":["Create component-driven React frontends.","Design clean Express & Node.js REST endpoints.","Persist and manage application data in MongoDB."],"skills":["React Interface Engineering","Node & Express APIs","MongoDB Schemas","Full-Stack Execution"]}'::jsonb, true, 'published', 6
  ) ON CONFLICT (slug) DO NOTHING;

  SELECT id INTO v_course_id FROM public.courses WHERE slug = 'mern-stack-development';
  IF v_course_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.course_modules WHERE course_id = v_course_id) THEN
    INSERT INTO public.course_modules (course_id, module_title, module_description, lecture_topics, projects, display_order) VALUES
      (v_course_id, 'MERN Stack Development: MongoDB Foundations', 'Structured module covering core concepts, guided labs, and practical builds.', '["Environment setup, Git workflow, and MongoDB core concepts","Create component-driven React frontends.","Hands-on exercises covering MongoDB & Express.js"]'::jsonb, '{"assignment":"MongoDB fundamentals & debugging drill","items":["MERN Stack Development starter console/module milestone"]}'::jsonb, 1),
      (v_course_id, 'Applied Express.js & Core Architecture', 'Structured module covering core concepts, guided labs, and practical builds.', '["Structured workflows with Express.js and React.js","Design clean Express & Node.js REST endpoints.","Practical skill focus: React Interface Engineering & Node & Express APIs"]'::jsonb, '{"assignment":"Express.js multi-component lab implementation","items":["Interactive Express.js intermediate build"]}'::jsonb, 2),
      (v_course_id, 'Integration Across MongoDB, Express.js, React.js', 'Structured module covering core concepts, guided labs, and practical builds.', '["Connecting React.js, Node.js, JavaScript (ES6+), Git end-to-end cleanly","Persist and manage application data in MongoDB.","Applying MongoDB Schemas in realistic scenarios"]'::jsonb, '{"assignment":"MERN Stack Development integration & code-review lab","items":["Integrated MongoDB + Express.js project sprint"]}'::jsonb, 3),
      (v_course_id, 'MERN Stack Development Capstone & Interview Readiness', 'Structured module covering core concepts, guided labs, and practical builds.', '["End-to-end capstone showcasing React Interface Engineering, Node & Express APIs, MongoDB Schemas, Full-Stack Execution","Repository cleanup, README documentation & architecture walkthrough","Mock technical Q&A covering MongoDB, Express.js, React.js decisions"]'::jsonb, '{"assignment":"Full-Stack Execution review & technical Q&A prep","items":["MERN Stack Development Production Capstone Build"]}'::jsonb, 4);
  END IF;

  INSERT INTO public.courses (
    title, slug, short_description, full_description, category,
    duration, eligibility, skill_level, course_image, technologies,
    learning_outcomes, featured, status, display_order
  ) VALUES (
    'Angular Development', 'angular-development', 'TypeScript, Angular Architecture, Routing & Reactive Forms.', 'Build structured, scalable single-page web applications with Angular, TypeScript, services, and REST integration.', 'Frontend Development',
    NULL, 'College students & graduates (track fit confirmed during counselling)', 'Beginner to Intermediate', '/images/courses/angular-development.svg', ARRAY['Angular', 'TypeScript', 'RxJS Concepts', 'HTML5 & CSS3', 'REST Integration', 'Git']::text[],
    '{"objectives":["Build modular Angular components and routed views.","Consume REST APIs and handle async state cleanly.","Implement accessible forms with validation."],"skills":["TypeScript Design","Angular Component Architecture","Routing & Forms","Responsive UI"]}'::jsonb, false, 'published', 7
  ) ON CONFLICT (slug) DO NOTHING;

  SELECT id INTO v_course_id FROM public.courses WHERE slug = 'angular-development';
  IF v_course_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.course_modules WHERE course_id = v_course_id) THEN
    INSERT INTO public.course_modules (course_id, module_title, module_description, lecture_topics, projects, display_order) VALUES
      (v_course_id, 'Angular Development: Angular Foundations', 'Structured module covering core concepts, guided labs, and practical builds.', '["Environment setup, Git workflow, and Angular core concepts","Build modular Angular components and routed views.","Hands-on exercises covering Angular & TypeScript"]'::jsonb, '{"assignment":"Angular fundamentals & debugging drill","items":["Angular Development starter console/module milestone"]}'::jsonb, 1),
      (v_course_id, 'Applied TypeScript & Core Architecture', 'Structured module covering core concepts, guided labs, and practical builds.', '["Structured workflows with TypeScript and RxJS Concepts","Consume REST APIs and handle async state cleanly.","Practical skill focus: TypeScript Design & Angular Component Architecture"]'::jsonb, '{"assignment":"TypeScript multi-component lab implementation","items":["Interactive TypeScript intermediate build"]}'::jsonb, 2),
      (v_course_id, 'Integration Across Angular, TypeScript, RxJS Concepts', 'Structured module covering core concepts, guided labs, and practical builds.', '["Connecting RxJS Concepts, HTML5 & CSS3, REST Integration, Git end-to-end cleanly","Implement accessible forms with validation.","Applying Routing & Forms in realistic scenarios"]'::jsonb, '{"assignment":"Angular Development integration & code-review lab","items":["Integrated Angular + TypeScript project sprint"]}'::jsonb, 3),
      (v_course_id, 'Angular Development Capstone & Interview Readiness', 'Structured module covering core concepts, guided labs, and practical builds.', '["End-to-end capstone showcasing TypeScript Design, Angular Component Architecture, Routing & Forms, Responsive UI","Repository cleanup, README documentation & architecture walkthrough","Mock technical Q&A covering Angular, TypeScript, RxJS Concepts decisions"]'::jsonb, '{"assignment":"Responsive UI review & technical Q&A prep","items":["Angular Development Production Capstone Build"]}'::jsonb, 4);
  END IF;

  INSERT INTO public.courses (
    title, slug, short_description, full_description, category,
    duration, eligibility, skill_level, course_image, technologies,
    learning_outcomes, featured, status, display_order
  ) VALUES (
    'React.js Development', 'reactjs-development', 'React Components, Hooks, Routing & Modern UI State.', 'Craft responsive, component-driven web interfaces with React.js, custom hooks, routing, and clean UI patterns.', 'Frontend Development',
    NULL, 'College students & graduates (track fit confirmed during counselling)', 'Beginner to Intermediate', '/images/courses/reactjs-development.svg', ARRAY['React.js', 'JavaScript (ES6+)', 'Tailwind CSS', 'React Router', 'REST APIs', 'Git']::text[],
    '{"objectives":["Compose reusable React components with modern hooks.","Handle client routing, API states, and form flows.","Build responsive, accessible web interfaces."],"skills":["React Hooks & Patterns","Client Routing & State","Accessible UI Craft","Frontend Performance"]}'::jsonb, false, 'published', 8
  ) ON CONFLICT (slug) DO NOTHING;

  SELECT id INTO v_course_id FROM public.courses WHERE slug = 'reactjs-development';
  IF v_course_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.course_modules WHERE course_id = v_course_id) THEN
    INSERT INTO public.course_modules (course_id, module_title, module_description, lecture_topics, projects, display_order) VALUES
      (v_course_id, 'React.js Development: React.js Foundations', 'Structured module covering core concepts, guided labs, and practical builds.', '["Environment setup, Git workflow, and React.js core concepts","Compose reusable React components with modern hooks.","Hands-on exercises covering React.js & JavaScript (ES6+)"]'::jsonb, '{"assignment":"React.js fundamentals & debugging drill","items":["React.js Development starter console/module milestone"]}'::jsonb, 1),
      (v_course_id, 'Applied JavaScript (ES6+) & Core Architecture', 'Structured module covering core concepts, guided labs, and practical builds.', '["Structured workflows with JavaScript (ES6+) and Tailwind CSS","Handle client routing, API states, and form flows.","Practical skill focus: React Hooks & Patterns & Client Routing & State"]'::jsonb, '{"assignment":"JavaScript (ES6+) multi-component lab implementation","items":["Interactive JavaScript (ES6+) intermediate build"]}'::jsonb, 2),
      (v_course_id, 'Integration Across React.js, JavaScript (ES6+), Tailwind CSS', 'Structured module covering core concepts, guided labs, and practical builds.', '["Connecting Tailwind CSS, React Router, REST APIs, Git end-to-end cleanly","Build responsive, accessible web interfaces.","Applying Accessible UI Craft in realistic scenarios"]'::jsonb, '{"assignment":"React.js Development integration & code-review lab","items":["Integrated React.js + JavaScript (ES6+) project sprint"]}'::jsonb, 3),
      (v_course_id, 'React.js Development Capstone & Interview Readiness', 'Structured module covering core concepts, guided labs, and practical builds.', '["End-to-end capstone showcasing React Hooks & Patterns, Client Routing & State, Accessible UI Craft, Frontend Performance","Repository cleanup, README documentation & architecture walkthrough","Mock technical Q&A covering React.js, JavaScript (ES6+), Tailwind CSS decisions"]'::jsonb, '{"assignment":"Frontend Performance review & technical Q&A prep","items":["React.js Development Production Capstone Build"]}'::jsonb, 4);
  END IF;

  INSERT INTO public.courses (
    title, slug, short_description, full_description, category,
    duration, eligibility, skill_level, course_image, technologies,
    learning_outcomes, featured, status, display_order
  ) VALUES (
    'Android Development', 'android-development', 'Kotlin/Java, Android Studio, Mobile UI & APIs.', 'Build native Android applications covering screen lifecycles, responsive layouts, local storage, and REST APIs.', 'Mobile Application',
    NULL, 'College students & graduates (track fit confirmed during counselling)', 'Beginner to Intermediate', '/images/courses/android-development.svg', ARRAY['Kotlin / Java', 'Android Studio', 'Mobile Layouts', 'REST APIs', 'Local Storage', 'Git']::text[],
    '{"objectives":["Navigate Android app lifecycles and responsive layouts.","Connect mobile views to APIs and local storage.","Test and debug apps across device sizes."],"skills":["Native Android Architecture","Mobile UI Design","API & Storage Integration","Mobile Debugging"]}'::jsonb, false, 'published', 9
  ) ON CONFLICT (slug) DO NOTHING;

  SELECT id INTO v_course_id FROM public.courses WHERE slug = 'android-development';
  IF v_course_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.course_modules WHERE course_id = v_course_id) THEN
    INSERT INTO public.course_modules (course_id, module_title, module_description, lecture_topics, projects, display_order) VALUES
      (v_course_id, 'Android Development: Kotlin / Java Foundations', 'Structured module covering core concepts, guided labs, and practical builds.', '["Environment setup, Git workflow, and Kotlin / Java core concepts","Navigate Android app lifecycles and responsive layouts.","Hands-on exercises covering Kotlin / Java & Android Studio"]'::jsonb, '{"assignment":"Kotlin / Java fundamentals & debugging drill","items":["Android Development starter console/module milestone"]}'::jsonb, 1),
      (v_course_id, 'Applied Android Studio & Core Architecture', 'Structured module covering core concepts, guided labs, and practical builds.', '["Structured workflows with Android Studio and Mobile Layouts","Connect mobile views to APIs and local storage.","Practical skill focus: Native Android Architecture & Mobile UI Design"]'::jsonb, '{"assignment":"Android Studio multi-component lab implementation","items":["Interactive Android Studio intermediate build"]}'::jsonb, 2),
      (v_course_id, 'Integration Across Kotlin / Java, Android Studio, Mobile Layouts', 'Structured module covering core concepts, guided labs, and practical builds.', '["Connecting Mobile Layouts, REST APIs, Local Storage, Git end-to-end cleanly","Test and debug apps across device sizes.","Applying API & Storage Integration in realistic scenarios"]'::jsonb, '{"assignment":"Android Development integration & code-review lab","items":["Integrated Kotlin / Java + Android Studio project sprint"]}'::jsonb, 3),
      (v_course_id, 'Android Development Capstone & Interview Readiness', 'Structured module covering core concepts, guided labs, and practical builds.', '["End-to-end capstone showcasing Native Android Architecture, Mobile UI Design, API & Storage Integration, Mobile Debugging","Repository cleanup, README documentation & architecture walkthrough","Mock technical Q&A covering Kotlin / Java, Android Studio, Mobile Layouts decisions"]'::jsonb, '{"assignment":"Mobile Debugging review & technical Q&A prep","items":["Android Development Production Capstone Build"]}'::jsonb, 4);
  END IF;

  INSERT INTO public.courses (
    title, slug, short_description, full_description, category,
    duration, eligibility, skill_level, course_image, technologies,
    learning_outcomes, featured, status, display_order
  ) VALUES (
    'Flutter Development', 'flutter-development', 'Cross-Platform iOS & Android Apps with Flutter & Dart.', 'Create smooth cross-platform mobile apps from one codebase using Dart, declarative Flutter widgets, and state patterns.', 'Mobile Application',
    NULL, 'College students & graduates (track fit confirmed during counselling)', 'Beginner to Intermediate', '/images/courses/flutter-development.svg', ARRAY['Dart', 'Flutter', 'Widget Trees', 'State Management', 'REST APIs', 'Git']::text[],
    '{"objectives":["Master Dart fundamentals and Flutter widget composition.","Build adaptive cross-platform screens and navigation.","Integrate REST APIs and clean state management."],"skills":["Dart Programming","Cross-Platform UI","Flutter State Patterns","API-Connected Mobile Apps"]}'::jsonb, false, 'published', 10
  ) ON CONFLICT (slug) DO NOTHING;

  SELECT id INTO v_course_id FROM public.courses WHERE slug = 'flutter-development';
  IF v_course_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.course_modules WHERE course_id = v_course_id) THEN
    INSERT INTO public.course_modules (course_id, module_title, module_description, lecture_topics, projects, display_order) VALUES
      (v_course_id, 'Flutter Development: Dart Foundations', 'Structured module covering core concepts, guided labs, and practical builds.', '["Environment setup, Git workflow, and Dart core concepts","Master Dart fundamentals and Flutter widget composition.","Hands-on exercises covering Dart & Flutter"]'::jsonb, '{"assignment":"Dart fundamentals & debugging drill","items":["Flutter Development starter console/module milestone"]}'::jsonb, 1),
      (v_course_id, 'Applied Flutter & Core Architecture', 'Structured module covering core concepts, guided labs, and practical builds.', '["Structured workflows with Flutter and Widget Trees","Build adaptive cross-platform screens and navigation.","Practical skill focus: Dart Programming & Cross-Platform UI"]'::jsonb, '{"assignment":"Flutter multi-component lab implementation","items":["Interactive Flutter intermediate build"]}'::jsonb, 2),
      (v_course_id, 'Integration Across Dart, Flutter, Widget Trees', 'Structured module covering core concepts, guided labs, and practical builds.', '["Connecting Widget Trees, State Management, REST APIs, Git end-to-end cleanly","Integrate REST APIs and clean state management.","Applying Flutter State Patterns in realistic scenarios"]'::jsonb, '{"assignment":"Flutter Development integration & code-review lab","items":["Integrated Dart + Flutter project sprint"]}'::jsonb, 3),
      (v_course_id, 'Flutter Development Capstone & Interview Readiness', 'Structured module covering core concepts, guided labs, and practical builds.', '["End-to-end capstone showcasing Dart Programming, Cross-Platform UI, Flutter State Patterns, API-Connected Mobile Apps","Repository cleanup, README documentation & architecture walkthrough","Mock technical Q&A covering Dart, Flutter, Widget Trees decisions"]'::jsonb, '{"assignment":"API-Connected Mobile Apps review & technical Q&A prep","items":["Flutter Development Production Capstone Build"]}'::jsonb, 4);
  END IF;

  INSERT INTO public.courses (
    title, slug, short_description, full_description, category,
    duration, eligibility, skill_level, course_image, technologies,
    learning_outcomes, featured, status, display_order
  ) VALUES (
    'C Programming', 'c-programming', 'Programming Logic, Pointers, Arrays & Memory Basics.', 'Builds rock-solid programming logic, memory understanding, and structured problem-solving from first principles.', 'Basic Courses',
    NULL, 'College students & graduates (track fit confirmed during counselling)', 'Beginner to Intermediate', '/images/courses/c-programming.svg', ARRAY['C Language', 'Pointers & Memory', 'Arrays & Structs', 'File I/O', 'Debugging']::text[],
    '{"objectives":["Write modular C programs with functions and structs.","Understand pointers and low-level memory behavior.","Solve foundational coding problems independently."],"skills":["Core Problem Solving","Pointer & Memory Intuition","Structured C Coding","Debugging Discipline"]}'::jsonb, false, 'published', 11
  ) ON CONFLICT (slug) DO NOTHING;

  SELECT id INTO v_course_id FROM public.courses WHERE slug = 'c-programming';
  IF v_course_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.course_modules WHERE course_id = v_course_id) THEN
    INSERT INTO public.course_modules (course_id, module_title, module_description, lecture_topics, projects, display_order) VALUES
      (v_course_id, 'C Programming: C Language Foundations', 'Structured module covering core concepts, guided labs, and practical builds.', '["Environment setup, Git workflow, and C Language core concepts","Write modular C programs with functions and structs.","Hands-on exercises covering C Language & Pointers & Memory"]'::jsonb, '{"assignment":"C Language fundamentals & debugging drill","items":["C Programming starter console/module milestone"]}'::jsonb, 1),
      (v_course_id, 'Applied Pointers & Memory & Core Architecture', 'Structured module covering core concepts, guided labs, and practical builds.', '["Structured workflows with Pointers & Memory and Arrays & Structs","Understand pointers and low-level memory behavior.","Practical skill focus: Core Problem Solving & Pointer & Memory Intuition"]'::jsonb, '{"assignment":"Pointers & Memory multi-component lab implementation","items":["Interactive Pointers & Memory intermediate build"]}'::jsonb, 2),
      (v_course_id, 'Integration Across C Language, Pointers & Memory, Arrays & Structs', 'Structured module covering core concepts, guided labs, and practical builds.', '["Connecting Arrays & Structs, File I/O, Debugging end-to-end cleanly","Solve foundational coding problems independently.","Applying Structured C Coding in realistic scenarios"]'::jsonb, '{"assignment":"C Programming integration & code-review lab","items":["Integrated C Language + Pointers & Memory project sprint"]}'::jsonb, 3),
      (v_course_id, 'C Programming Capstone & Interview Readiness', 'Structured module covering core concepts, guided labs, and practical builds.', '["End-to-end capstone showcasing Core Problem Solving, Pointer & Memory Intuition, Structured C Coding, Debugging Discipline","Repository cleanup, README documentation & architecture walkthrough","Mock technical Q&A covering C Language, Pointers & Memory, Arrays & Structs decisions"]'::jsonb, '{"assignment":"Debugging Discipline review & technical Q&A prep","items":["C Programming Production Capstone Build"]}'::jsonb, 4);
  END IF;

  INSERT INTO public.courses (
    title, slug, short_description, full_description, category,
    duration, eligibility, skill_level, course_image, technologies,
    learning_outcomes, featured, status, display_order
  ) VALUES (
    'Core Java', 'core-java', 'OOP Principles, Collections, Exceptions & Core Java.', 'Transforms classroom Java syntax into strong object-oriented engineering skills ready for DSA and backend stacks.', 'Basic Courses',
    NULL, 'College students & graduates (track fit confirmed during counselling)', 'Beginner to Intermediate', '/images/courses/core-java.svg', ARRAY['Java SE', 'OOP Principles', 'Collections Framework', 'Exception Handling', 'Git']::text[],
    '{"objectives":["Model domains cleanly with OOP design principles.","Use Java Collections and handle runtime exceptions safely.","Build readiness for Advance Java, DSA, and FullStack."],"skills":["Object-Oriented Design","Java Collections","Clean Error Handling","Interview-Ready Java"]}'::jsonb, false, 'published', 12
  ) ON CONFLICT (slug) DO NOTHING;

  SELECT id INTO v_course_id FROM public.courses WHERE slug = 'core-java';
  IF v_course_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.course_modules WHERE course_id = v_course_id) THEN
    INSERT INTO public.course_modules (course_id, module_title, module_description, lecture_topics, projects, display_order) VALUES
      (v_course_id, 'Core Java: Java SE Foundations', 'Structured module covering core concepts, guided labs, and practical builds.', '["Environment setup, Git workflow, and Java SE core concepts","Model domains cleanly with OOP design principles.","Hands-on exercises covering Java SE & OOP Principles"]'::jsonb, '{"assignment":"Java SE fundamentals & debugging drill","items":["Core Java starter console/module milestone"]}'::jsonb, 1),
      (v_course_id, 'Applied OOP Principles & Core Architecture', 'Structured module covering core concepts, guided labs, and practical builds.', '["Structured workflows with OOP Principles and Collections Framework","Use Java Collections and handle runtime exceptions safely.","Practical skill focus: Object-Oriented Design & Java Collections"]'::jsonb, '{"assignment":"OOP Principles multi-component lab implementation","items":["Interactive OOP Principles intermediate build"]}'::jsonb, 2),
      (v_course_id, 'Integration Across Java SE, OOP Principles, Collections Framework', 'Structured module covering core concepts, guided labs, and practical builds.', '["Connecting Collections Framework, Exception Handling, Git end-to-end cleanly","Build readiness for Advance Java, DSA, and FullStack.","Applying Clean Error Handling in realistic scenarios"]'::jsonb, '{"assignment":"Core Java integration & code-review lab","items":["Integrated Java SE + OOP Principles project sprint"]}'::jsonb, 3),
      (v_course_id, 'Core Java Capstone & Interview Readiness', 'Structured module covering core concepts, guided labs, and practical builds.', '["End-to-end capstone showcasing Object-Oriented Design, Java Collections, Clean Error Handling, Interview-Ready Java","Repository cleanup, README documentation & architecture walkthrough","Mock technical Q&A covering Java SE, OOP Principles, Collections Framework decisions"]'::jsonb, '{"assignment":"Interview-Ready Java review & technical Q&A prep","items":["Core Java Production Capstone Build"]}'::jsonb, 4);
  END IF;

  INSERT INTO public.courses (
    title, slug, short_description, full_description, category,
    duration, eligibility, skill_level, course_image, technologies,
    learning_outcomes, featured, status, display_order
  ) VALUES (
    'Advance Java', 'advance-java', 'JDBC Database Connectivity, Servlets, JSP & MVC.', 'Bridges Core Java to server-side web engineering using JDBC, Servlets, JSP concepts, and MVC separation.', 'Basic Courses',
    NULL, 'College students & graduates (track fit confirmed during counselling)', 'Beginner to Intermediate', '/images/courses/advance-java.svg', ARRAY['JDBC', 'Servlets', 'JSP Concepts', 'SQL Integration', 'HTTP & Sessions', 'MVC']::text[],
    '{"objectives":["Connect Java apps to SQL databases via JDBC.","Handle HTTP requests, responses, and sessions cleanly.","Structure server-side web modules using MVC."],"skills":["JDBC Database Connectivity","JVM Web Flow","MVC Backend Structure","Spring Readiness"]}'::jsonb, false, 'published', 13
  ) ON CONFLICT (slug) DO NOTHING;

  SELECT id INTO v_course_id FROM public.courses WHERE slug = 'advance-java';
  IF v_course_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.course_modules WHERE course_id = v_course_id) THEN
    INSERT INTO public.course_modules (course_id, module_title, module_description, lecture_topics, projects, display_order) VALUES
      (v_course_id, 'Advance Java: JDBC Foundations', 'Structured module covering core concepts, guided labs, and practical builds.', '["Environment setup, Git workflow, and JDBC core concepts","Connect Java apps to SQL databases via JDBC.","Hands-on exercises covering JDBC & Servlets"]'::jsonb, '{"assignment":"JDBC fundamentals & debugging drill","items":["Advance Java starter console/module milestone"]}'::jsonb, 1),
      (v_course_id, 'Applied Servlets & Core Architecture', 'Structured module covering core concepts, guided labs, and practical builds.', '["Structured workflows with Servlets and JSP Concepts","Handle HTTP requests, responses, and sessions cleanly.","Practical skill focus: JDBC Database Connectivity & JVM Web Flow"]'::jsonb, '{"assignment":"Servlets multi-component lab implementation","items":["Interactive Servlets intermediate build"]}'::jsonb, 2),
      (v_course_id, 'Integration Across JDBC, Servlets, JSP Concepts', 'Structured module covering core concepts, guided labs, and practical builds.', '["Connecting JSP Concepts, SQL Integration, HTTP & Sessions, MVC end-to-end cleanly","Structure server-side web modules using MVC.","Applying MVC Backend Structure in realistic scenarios"]'::jsonb, '{"assignment":"Advance Java integration & code-review lab","items":["Integrated JDBC + Servlets project sprint"]}'::jsonb, 3),
      (v_course_id, 'Advance Java Capstone & Interview Readiness', 'Structured module covering core concepts, guided labs, and practical builds.', '["End-to-end capstone showcasing JDBC Database Connectivity, JVM Web Flow, MVC Backend Structure, Spring Readiness","Repository cleanup, README documentation & architecture walkthrough","Mock technical Q&A covering JDBC, Servlets, JSP Concepts decisions"]'::jsonb, '{"assignment":"Spring Readiness review & technical Q&A prep","items":["Advance Java Production Capstone Build"]}'::jsonb, 4);
  END IF;

  INSERT INTO public.courses (
    title, slug, short_description, full_description, category,
    duration, eligibility, skill_level, course_image, technologies,
    learning_outcomes, featured, status, display_order
  ) VALUES (
    'DSA', 'dsa', 'Arrays, Trees, Graphs, Recursion & Complexity Analysis.', 'Systematic algorithmic problem-solving for coding assessments and technical interviews—focused on reasoning over memorization.', 'Basic Courses',
    NULL, 'College students & graduates (track fit confirmed during counselling)', 'Beginner to Intermediate', '/images/courses/dsa.svg', ARRAY['Arrays & Strings', 'Linked Lists & Stacks', 'Trees & Graphs', 'Recursion & DP', 'Big-O']::text[],
    '{"objectives":["Evaluate time and space tradeoffs before coding.","Apply core patterns across trees, graphs, and DP.","Explain problem solutions clearly in technical interviews."],"skills":["Algorithmic Thinking","Complexity Analysis","Data Structure Mastery","Technical Interview Fluency"]}'::jsonb, true, 'published', 14
  ) ON CONFLICT (slug) DO NOTHING;

  SELECT id INTO v_course_id FROM public.courses WHERE slug = 'dsa';
  IF v_course_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.course_modules WHERE course_id = v_course_id) THEN
    INSERT INTO public.course_modules (course_id, module_title, module_description, lecture_topics, projects, display_order) VALUES
      (v_course_id, 'DSA: Arrays & Strings Foundations', 'Structured module covering core concepts, guided labs, and practical builds.', '["Environment setup, Git workflow, and Arrays & Strings core concepts","Evaluate time and space tradeoffs before coding.","Hands-on exercises covering Arrays & Strings & Linked Lists & Stacks"]'::jsonb, '{"assignment":"Arrays & Strings fundamentals & debugging drill","items":["DSA starter console/module milestone"]}'::jsonb, 1),
      (v_course_id, 'Applied Linked Lists & Stacks & Core Architecture', 'Structured module covering core concepts, guided labs, and practical builds.', '["Structured workflows with Linked Lists & Stacks and Trees & Graphs","Apply core patterns across trees, graphs, and DP.","Practical skill focus: Algorithmic Thinking & Complexity Analysis"]'::jsonb, '{"assignment":"Linked Lists & Stacks multi-component lab implementation","items":["Interactive Linked Lists & Stacks intermediate build"]}'::jsonb, 2),
      (v_course_id, 'Integration Across Arrays & Strings, Linked Lists & Stacks, Trees & Graphs', 'Structured module covering core concepts, guided labs, and practical builds.', '["Connecting Trees & Graphs, Recursion & DP, Big-O end-to-end cleanly","Explain problem solutions clearly in technical interviews.","Applying Data Structure Mastery in realistic scenarios"]'::jsonb, '{"assignment":"DSA integration & code-review lab","items":["Integrated Arrays & Strings + Linked Lists & Stacks project sprint"]}'::jsonb, 3),
      (v_course_id, 'DSA Capstone & Interview Readiness', 'Structured module covering core concepts, guided labs, and practical builds.', '["End-to-end capstone showcasing Algorithmic Thinking, Complexity Analysis, Data Structure Mastery, Technical Interview Fluency","Repository cleanup, README documentation & architecture walkthrough","Mock technical Q&A covering Arrays & Strings, Linked Lists & Stacks, Trees & Graphs decisions"]'::jsonb, '{"assignment":"Technical Interview Fluency review & technical Q&A prep","items":["DSA Production Capstone Build"]}'::jsonb, 4);
  END IF;

  INSERT INTO public.courses (
    title, slug, short_description, full_description, category,
    duration, eligibility, skill_level, course_image, technologies,
    learning_outcomes, featured, status, display_order
  ) VALUES (
    'RDBMS', 'rdbms', 'SQL Queries, Joins, Schema Design & Normalization.', 'Practical relational database modeling, normalization, SQL querying, and transaction reliability tested in tech interviews.', 'Basic Courses',
    NULL, 'College students & graduates (track fit confirmed during counselling)', 'Beginner to Intermediate', '/images/courses/rdbms.svg', ARRAY['SQL', 'Schema Design', 'Normalization', 'Joins & Subqueries', 'Indexing', 'ACID']::text[],
    '{"objectives":["Design normalized relational database schemas.","Write fluent SQL queries with joins and aggregations.","Understand indexing and ACID transaction concepts."],"skills":["Relational Modeling","Fluent SQL Querying","Data Integrity","Database Interview Prep"]}'::jsonb, false, 'published', 15
  ) ON CONFLICT (slug) DO NOTHING;

  SELECT id INTO v_course_id FROM public.courses WHERE slug = 'rdbms';
  IF v_course_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.course_modules WHERE course_id = v_course_id) THEN
    INSERT INTO public.course_modules (course_id, module_title, module_description, lecture_topics, projects, display_order) VALUES
      (v_course_id, 'RDBMS: SQL Foundations', 'Structured module covering core concepts, guided labs, and practical builds.', '["Environment setup, Git workflow, and SQL core concepts","Design normalized relational database schemas.","Hands-on exercises covering SQL & Schema Design"]'::jsonb, '{"assignment":"SQL fundamentals & debugging drill","items":["RDBMS starter console/module milestone"]}'::jsonb, 1),
      (v_course_id, 'Applied Schema Design & Core Architecture', 'Structured module covering core concepts, guided labs, and practical builds.', '["Structured workflows with Schema Design and Normalization","Write fluent SQL queries with joins and aggregations.","Practical skill focus: Relational Modeling & Fluent SQL Querying"]'::jsonb, '{"assignment":"Schema Design multi-component lab implementation","items":["Interactive Schema Design intermediate build"]}'::jsonb, 2),
      (v_course_id, 'Integration Across SQL, Schema Design, Normalization', 'Structured module covering core concepts, guided labs, and practical builds.', '["Connecting Normalization, Joins & Subqueries, Indexing, ACID end-to-end cleanly","Understand indexing and ACID transaction concepts.","Applying Data Integrity in realistic scenarios"]'::jsonb, '{"assignment":"RDBMS integration & code-review lab","items":["Integrated SQL + Schema Design project sprint"]}'::jsonb, 3),
      (v_course_id, 'RDBMS Capstone & Interview Readiness', 'Structured module covering core concepts, guided labs, and practical builds.', '["End-to-end capstone showcasing Relational Modeling, Fluent SQL Querying, Data Integrity, Database Interview Prep","Repository cleanup, README documentation & architecture walkthrough","Mock technical Q&A covering SQL, Schema Design, Normalization decisions"]'::jsonb, '{"assignment":"Database Interview Prep review & technical Q&A prep","items":["RDBMS Production Capstone Build"]}'::jsonb, 4);
  END IF;

  INSERT INTO public.courses (
    title, slug, short_description, full_description, category,
    duration, eligibility, skill_level, course_image, technologies,
    learning_outcomes, featured, status, display_order
  ) VALUES (
    'Data Science & AI', 'data-science-and-ai', 'Python, Pandas, ML Algorithms & Data Visualization.', 'Move from Python and statistics into practical data exploration, supervised/unsupervised ML, and model evaluation.', 'Other Specialized Courses',
    NULL, 'College students & graduates (track fit confirmed during counselling)', 'Beginner to Intermediate', '/images/courses/data-science-and-ai.svg', ARRAY['Python', 'NumPy & Pandas', 'Visualization', 'Machine Learning', 'Model Evaluation']::text[],
    '{"objectives":["Clean, analyze, and visualize real datasets cleanly.","Train, validate, and evaluate core ML models.","Structure reproducible AI/ML experiment code."],"skills":["Exploratory Data Analysis","Applied ML Workflows","Model Evaluation","AI Project Structure"]}'::jsonb, true, 'published', 16
  ) ON CONFLICT (slug) DO NOTHING;

  SELECT id INTO v_course_id FROM public.courses WHERE slug = 'data-science-and-ai';
  IF v_course_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.course_modules WHERE course_id = v_course_id) THEN
    INSERT INTO public.course_modules (course_id, module_title, module_description, lecture_topics, projects, display_order) VALUES
      (v_course_id, 'Data Science & AI: Python Foundations', 'Structured module covering core concepts, guided labs, and practical builds.', '["Environment setup, Git workflow, and Python core concepts","Clean, analyze, and visualize real datasets cleanly.","Hands-on exercises covering Python & NumPy & Pandas"]'::jsonb, '{"assignment":"Python fundamentals & debugging drill","items":["Data Science & AI starter console/module milestone"]}'::jsonb, 1),
      (v_course_id, 'Applied NumPy & Pandas & Core Architecture', 'Structured module covering core concepts, guided labs, and practical builds.', '["Structured workflows with NumPy & Pandas and Visualization","Train, validate, and evaluate core ML models.","Practical skill focus: Exploratory Data Analysis & Applied ML Workflows"]'::jsonb, '{"assignment":"NumPy & Pandas multi-component lab implementation","items":["Interactive NumPy & Pandas intermediate build"]}'::jsonb, 2),
      (v_course_id, 'Integration Across Python, NumPy & Pandas, Visualization', 'Structured module covering core concepts, guided labs, and practical builds.', '["Connecting Visualization, Machine Learning, Model Evaluation end-to-end cleanly","Structure reproducible AI/ML experiment code.","Applying Model Evaluation in realistic scenarios"]'::jsonb, '{"assignment":"Data Science & AI integration & code-review lab","items":["Integrated Python + NumPy & Pandas project sprint"]}'::jsonb, 3),
      (v_course_id, 'Data Science & AI Capstone & Interview Readiness', 'Structured module covering core concepts, guided labs, and practical builds.', '["End-to-end capstone showcasing Exploratory Data Analysis, Applied ML Workflows, Model Evaluation, AI Project Structure","Repository cleanup, README documentation & architecture walkthrough","Mock technical Q&A covering Python, NumPy & Pandas, Visualization decisions"]'::jsonb, '{"assignment":"AI Project Structure review & technical Q&A prep","items":["Data Science & AI Production Capstone Build"]}'::jsonb, 4);
  END IF;

  INSERT INTO public.courses (
    title, slug, short_description, full_description, category,
    duration, eligibility, skill_level, course_image, technologies,
    learning_outcomes, featured, status, display_order
  ) VALUES (
    'Data Analyst', 'data-analyst', 'SQL, Excel, Python Analysis & BI Dashboards.', 'Turn raw business datasets into clear insights through SQL querying, spreadsheets, data cleaning, and visual dashboards.', 'Other Specialized Courses',
    NULL, 'College students & graduates (track fit confirmed during counselling)', 'Beginner to Intermediate', '/images/courses/data-analyst.svg', ARRAY['SQL', 'Excel / Spreadsheets', 'Python Basics', 'Data Cleaning', 'BI Dashboards']::text[],
    '{"objectives":["Query and aggregate datasets cleanly with SQL.","Clean data and surface meaningful patterns.","Design clear dashboards answering business metrics."],"skills":["Data Preparation","Analytical SQL","Dashboard Design","Insight Communication"]}'::jsonb, false, 'published', 17
  ) ON CONFLICT (slug) DO NOTHING;

  SELECT id INTO v_course_id FROM public.courses WHERE slug = 'data-analyst';
  IF v_course_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.course_modules WHERE course_id = v_course_id) THEN
    INSERT INTO public.course_modules (course_id, module_title, module_description, lecture_topics, projects, display_order) VALUES
      (v_course_id, 'Data Analyst: SQL Foundations', 'Structured module covering core concepts, guided labs, and practical builds.', '["Environment setup, Git workflow, and SQL core concepts","Query and aggregate datasets cleanly with SQL.","Hands-on exercises covering SQL & Excel / Spreadsheets"]'::jsonb, '{"assignment":"SQL fundamentals & debugging drill","items":["Data Analyst starter console/module milestone"]}'::jsonb, 1),
      (v_course_id, 'Applied Excel / Spreadsheets & Core Architecture', 'Structured module covering core concepts, guided labs, and practical builds.', '["Structured workflows with Excel / Spreadsheets and Python Basics","Clean data and surface meaningful patterns.","Practical skill focus: Data Preparation & Analytical SQL"]'::jsonb, '{"assignment":"Excel / Spreadsheets multi-component lab implementation","items":["Interactive Excel / Spreadsheets intermediate build"]}'::jsonb, 2),
      (v_course_id, 'Integration Across SQL, Excel / Spreadsheets, Python Basics', 'Structured module covering core concepts, guided labs, and practical builds.', '["Connecting Python Basics, Data Cleaning, BI Dashboards end-to-end cleanly","Design clear dashboards answering business metrics.","Applying Dashboard Design in realistic scenarios"]'::jsonb, '{"assignment":"Data Analyst integration & code-review lab","items":["Integrated SQL + Excel / Spreadsheets project sprint"]}'::jsonb, 3),
      (v_course_id, 'Data Analyst Capstone & Interview Readiness', 'Structured module covering core concepts, guided labs, and practical builds.', '["End-to-end capstone showcasing Data Preparation, Analytical SQL, Dashboard Design, Insight Communication","Repository cleanup, README documentation & architecture walkthrough","Mock technical Q&A covering SQL, Excel / Spreadsheets, Python Basics decisions"]'::jsonb, '{"assignment":"Insight Communication review & technical Q&A prep","items":["Data Analyst Production Capstone Build"]}'::jsonb, 4);
  END IF;

  INSERT INTO public.courses (
    title, slug, short_description, full_description, category,
    duration, eligibility, skill_level, course_image, technologies,
    learning_outcomes, featured, status, display_order
  ) VALUES (
    'DevOps', 'devops', 'Linux, Git Workflows, Docker, CI/CD & Cloud Basics.', 'Bridge local development to reliable production shipping with Linux essentials, Docker containers, and CI/CD pipelines.', 'Other Specialized Courses',
    NULL, 'College students & graduates (track fit confirmed during counselling)', 'Beginner to Intermediate', '/images/courses/devops.svg', ARRAY['Linux & Shell', 'Git Workflows', 'Docker', 'CI/CD Pipelines', 'Cloud Basics']::text[],
    '{"objectives":["Work confidently in Linux and shell automation.","Containerize apps with Docker and automate CI/CD checks.","Understand modern deployment workflows."],"skills":["Linux & Shell Basics","Containerization","CI/CD Thinking","Deployment Readiness"]}'::jsonb, true, 'published', 18
  ) ON CONFLICT (slug) DO NOTHING;

  SELECT id INTO v_course_id FROM public.courses WHERE slug = 'devops';
  IF v_course_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.course_modules WHERE course_id = v_course_id) THEN
    INSERT INTO public.course_modules (course_id, module_title, module_description, lecture_topics, projects, display_order) VALUES
      (v_course_id, 'DevOps: Linux & Shell Foundations', 'Structured module covering core concepts, guided labs, and practical builds.', '["Environment setup, Git workflow, and Linux & Shell core concepts","Work confidently in Linux and shell automation.","Hands-on exercises covering Linux & Shell & Git Workflows"]'::jsonb, '{"assignment":"Linux & Shell fundamentals & debugging drill","items":["DevOps starter console/module milestone"]}'::jsonb, 1),
      (v_course_id, 'Applied Git Workflows & Core Architecture', 'Structured module covering core concepts, guided labs, and practical builds.', '["Structured workflows with Git Workflows and Docker","Containerize apps with Docker and automate CI/CD checks.","Practical skill focus: Linux & Shell Basics & Containerization"]'::jsonb, '{"assignment":"Git Workflows multi-component lab implementation","items":["Interactive Git Workflows intermediate build"]}'::jsonb, 2),
      (v_course_id, 'Integration Across Linux & Shell, Git Workflows, Docker', 'Structured module covering core concepts, guided labs, and practical builds.', '["Connecting Docker, CI/CD Pipelines, Cloud Basics end-to-end cleanly","Understand modern deployment workflows.","Applying CI/CD Thinking in realistic scenarios"]'::jsonb, '{"assignment":"DevOps integration & code-review lab","items":["Integrated Linux & Shell + Git Workflows project sprint"]}'::jsonb, 3),
      (v_course_id, 'DevOps Capstone & Interview Readiness', 'Structured module covering core concepts, guided labs, and practical builds.', '["End-to-end capstone showcasing Linux & Shell Basics, Containerization, CI/CD Thinking, Deployment Readiness","Repository cleanup, README documentation & architecture walkthrough","Mock technical Q&A covering Linux & Shell, Git Workflows, Docker decisions"]'::jsonb, '{"assignment":"Deployment Readiness review & technical Q&A prep","items":["DevOps Production Capstone Build"]}'::jsonb, 4);
  END IF;

  INSERT INTO public.courses (
    title, slug, short_description, full_description, category,
    duration, eligibility, skill_level, course_image, technologies,
    learning_outcomes, featured, status, display_order
  ) VALUES (
    'Cyber Security', 'cyber-security', 'Network Security, OWASP Risks & Defensive Practicals.', 'Core defensive security across networking fundamentals, web vulnerabilities, and practical system hardening.', 'Other Specialized Courses',
    NULL, 'College students & graduates (track fit confirmed during counselling)', 'Beginner to Intermediate', '/images/courses/cyber-security.svg', ARRAY['Networking', 'Linux Security', 'OWASP Awareness', 'Web Security', 'Threat Modeling']::text[],
    '{"objectives":["Understand TCP/IP, HTTP, and core security defenses.","Identify common web vulnerabilities and fixes.","Apply responsible defensive security practices."],"skills":["Network Literacy","Web Security Awareness","Defensive Hardening","Security Assessment Basics"]}'::jsonb, false, 'published', 19
  ) ON CONFLICT (slug) DO NOTHING;

  SELECT id INTO v_course_id FROM public.courses WHERE slug = 'cyber-security';
  IF v_course_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.course_modules WHERE course_id = v_course_id) THEN
    INSERT INTO public.course_modules (course_id, module_title, module_description, lecture_topics, projects, display_order) VALUES
      (v_course_id, 'Cyber Security: Networking Foundations', 'Structured module covering core concepts, guided labs, and practical builds.', '["Environment setup, Git workflow, and Networking core concepts","Understand TCP/IP, HTTP, and core security defenses.","Hands-on exercises covering Networking & Linux Security"]'::jsonb, '{"assignment":"Networking fundamentals & debugging drill","items":["Cyber Security starter console/module milestone"]}'::jsonb, 1),
      (v_course_id, 'Applied Linux Security & Core Architecture', 'Structured module covering core concepts, guided labs, and practical builds.', '["Structured workflows with Linux Security and OWASP Awareness","Identify common web vulnerabilities and fixes.","Practical skill focus: Network Literacy & Web Security Awareness"]'::jsonb, '{"assignment":"Linux Security multi-component lab implementation","items":["Interactive Linux Security intermediate build"]}'::jsonb, 2),
      (v_course_id, 'Integration Across Networking, Linux Security, OWASP Awareness', 'Structured module covering core concepts, guided labs, and practical builds.', '["Connecting OWASP Awareness, Web Security, Threat Modeling end-to-end cleanly","Apply responsible defensive security practices.","Applying Defensive Hardening in realistic scenarios"]'::jsonb, '{"assignment":"Cyber Security integration & code-review lab","items":["Integrated Networking + Linux Security project sprint"]}'::jsonb, 3),
      (v_course_id, 'Cyber Security Capstone & Interview Readiness', 'Structured module covering core concepts, guided labs, and practical builds.', '["End-to-end capstone showcasing Network Literacy, Web Security Awareness, Defensive Hardening, Security Assessment Basics","Repository cleanup, README documentation & architecture walkthrough","Mock technical Q&A covering Networking, Linux Security, OWASP Awareness decisions"]'::jsonb, '{"assignment":"Security Assessment Basics review & technical Q&A prep","items":["Cyber Security Production Capstone Build"]}'::jsonb, 4);
  END IF;

  INSERT INTO public.courses (
    title, slug, short_description, full_description, category,
    duration, eligibility, skill_level, course_image, technologies,
    learning_outcomes, featured, status, display_order
  ) VALUES (
    'Salesforce Development', 'salesforce-development', 'CRM Admin, Data Modeling, Apex & Lightning Basics.', 'Cloud CRM architecture, data modeling, declarative automation, SOQL querying, and programmatic Apex development.', 'Other Specialized Courses',
    NULL, 'College students & graduates (track fit confirmed during counselling)', 'Beginner to Intermediate', '/images/courses/salesforce-development.svg', ARRAY['CRM Modeling', 'Automation Flows', 'Apex Basics', 'SOQL', 'Lightning UI']::text[],
    '{"objectives":["Design custom CRM objects, rules, and security.","Automate business workflows declaratively and in Apex.","Query records with SOQL and customize Lightning UIs."],"skills":["CRM Architecture","Process Automation","Apex & SOQL","Cloud App Customization"]}'::jsonb, false, 'published', 20
  ) ON CONFLICT (slug) DO NOTHING;

  SELECT id INTO v_course_id FROM public.courses WHERE slug = 'salesforce-development';
  IF v_course_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.course_modules WHERE course_id = v_course_id) THEN
    INSERT INTO public.course_modules (course_id, module_title, module_description, lecture_topics, projects, display_order) VALUES
      (v_course_id, 'Salesforce Development: CRM Modeling Foundations', 'Structured module covering core concepts, guided labs, and practical builds.', '["Environment setup, Git workflow, and CRM Modeling core concepts","Design custom CRM objects, rules, and security.","Hands-on exercises covering CRM Modeling & Automation Flows"]'::jsonb, '{"assignment":"CRM Modeling fundamentals & debugging drill","items":["Salesforce Development starter console/module milestone"]}'::jsonb, 1),
      (v_course_id, 'Applied Automation Flows & Core Architecture', 'Structured module covering core concepts, guided labs, and practical builds.', '["Structured workflows with Automation Flows and Apex Basics","Automate business workflows declaratively and in Apex.","Practical skill focus: CRM Architecture & Process Automation"]'::jsonb, '{"assignment":"Automation Flows multi-component lab implementation","items":["Interactive Automation Flows intermediate build"]}'::jsonb, 2),
      (v_course_id, 'Integration Across CRM Modeling, Automation Flows, Apex Basics', 'Structured module covering core concepts, guided labs, and practical builds.', '["Connecting Apex Basics, SOQL, Lightning UI end-to-end cleanly","Query records with SOQL and customize Lightning UIs.","Applying Apex & SOQL in realistic scenarios"]'::jsonb, '{"assignment":"Salesforce Development integration & code-review lab","items":["Integrated CRM Modeling + Automation Flows project sprint"]}'::jsonb, 3),
      (v_course_id, 'Salesforce Development Capstone & Interview Readiness', 'Structured module covering core concepts, guided labs, and practical builds.', '["End-to-end capstone showcasing CRM Architecture, Process Automation, Apex & SOQL, Cloud App Customization","Repository cleanup, README documentation & architecture walkthrough","Mock technical Q&A covering CRM Modeling, Automation Flows, Apex Basics decisions"]'::jsonb, '{"assignment":"Cloud App Customization review & technical Q&A prep","items":["Salesforce Development Production Capstone Build"]}'::jsonb, 4);
  END IF;

  INSERT INTO public.courses (
    title, slug, short_description, full_description, category,
    duration, eligibility, skill_level, course_image, technologies,
    learning_outcomes, featured, status, display_order
  ) VALUES (
    'Digital Marketing', 'digital-marketing', 'SEO, SEM, Social Campaigns, Analytics & Funnel Growth.', 'Practical digital growth execution covering search visibility, multi-channel campaigns, analytics, and performance reporting.', 'Other Specialized Courses',
    NULL, 'College students & graduates (track fit confirmed during counselling)', 'Beginner to Intermediate', '/images/courses/digital-marketing.svg', ARRAY['SEO Foundations', 'Content Strategy', 'Search & Social', 'Web Analytics', 'Reporting']::text[],
    '{"objectives":["Plan SEO-friendly content and keyword structures.","Run measurable multi-channel growth campaigns.","Interpret funnel analytics and campaign ROI."],"skills":["On-Page & Technical SEO","Campaign Execution","Analytics Literacy","Growth Reporting"]}'::jsonb, false, 'published', 21
  ) ON CONFLICT (slug) DO NOTHING;

  SELECT id INTO v_course_id FROM public.courses WHERE slug = 'digital-marketing';
  IF v_course_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.course_modules WHERE course_id = v_course_id) THEN
    INSERT INTO public.course_modules (course_id, module_title, module_description, lecture_topics, projects, display_order) VALUES
      (v_course_id, 'Digital Marketing: SEO Foundations Foundations', 'Structured module covering core concepts, guided labs, and practical builds.', '["Environment setup, Git workflow, and SEO Foundations core concepts","Plan SEO-friendly content and keyword structures.","Hands-on exercises covering SEO Foundations & Content Strategy"]'::jsonb, '{"assignment":"SEO Foundations fundamentals & debugging drill","items":["Digital Marketing starter console/module milestone"]}'::jsonb, 1),
      (v_course_id, 'Applied Content Strategy & Core Architecture', 'Structured module covering core concepts, guided labs, and practical builds.', '["Structured workflows with Content Strategy and Search & Social","Run measurable multi-channel growth campaigns.","Practical skill focus: On-Page & Technical SEO & Campaign Execution"]'::jsonb, '{"assignment":"Content Strategy multi-component lab implementation","items":["Interactive Content Strategy intermediate build"]}'::jsonb, 2),
      (v_course_id, 'Integration Across SEO Foundations, Content Strategy, Search & Social', 'Structured module covering core concepts, guided labs, and practical builds.', '["Connecting Search & Social, Web Analytics, Reporting end-to-end cleanly","Interpret funnel analytics and campaign ROI.","Applying Analytics Literacy in realistic scenarios"]'::jsonb, '{"assignment":"Digital Marketing integration & code-review lab","items":["Integrated SEO Foundations + Content Strategy project sprint"]}'::jsonb, 3),
      (v_course_id, 'Digital Marketing Capstone & Interview Readiness', 'Structured module covering core concepts, guided labs, and practical builds.', '["End-to-end capstone showcasing On-Page & Technical SEO, Campaign Execution, Analytics Literacy, Growth Reporting","Repository cleanup, README documentation & architecture walkthrough","Mock technical Q&A covering SEO Foundations, Content Strategy, Search & Social decisions"]'::jsonb, '{"assignment":"Growth Reporting review & technical Q&A prep","items":["Digital Marketing Production Capstone Build"]}'::jsonb, 4);
  END IF;

  INSERT INTO public.courses (
    title, slug, short_description, full_description, category,
    duration, eligibility, skill_level, course_image, technologies,
    learning_outcomes, featured, status, display_order
  ) VALUES (
    'UI / UX', 'ui-ux', 'User Flows, Wireframes, Design Systems & Prototyping.', 'User-centered product design from research and wireframing to clean component systems and developer-ready prototypes.', 'Other Specialized Courses',
    NULL, 'College students & graduates (track fit confirmed during counselling)', 'Beginner to Intermediate', '/images/courses/ui-ux.svg', ARRAY['User Research', 'Wireframing', 'Design Systems', 'Prototyping', 'Accessibility']::text[],
    '{"objectives":["Map clear user flows and usability improvements.","Design consistent, accessible UI component systems.","Build interactive prototypes ready for handoff."],"skills":["Information Architecture","UI System Craft","Accessible Design","Interactive Prototyping"]}'::jsonb, false, 'published', 22
  ) ON CONFLICT (slug) DO NOTHING;

  SELECT id INTO v_course_id FROM public.courses WHERE slug = 'ui-ux';
  IF v_course_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.course_modules WHERE course_id = v_course_id) THEN
    INSERT INTO public.course_modules (course_id, module_title, module_description, lecture_topics, projects, display_order) VALUES
      (v_course_id, 'UI / UX: User Research Foundations', 'Structured module covering core concepts, guided labs, and practical builds.', '["Environment setup, Git workflow, and User Research core concepts","Map clear user flows and usability improvements.","Hands-on exercises covering User Research & Wireframing"]'::jsonb, '{"assignment":"User Research fundamentals & debugging drill","items":["UI / UX starter console/module milestone"]}'::jsonb, 1),
      (v_course_id, 'Applied Wireframing & Core Architecture', 'Structured module covering core concepts, guided labs, and practical builds.', '["Structured workflows with Wireframing and Design Systems","Design consistent, accessible UI component systems.","Practical skill focus: Information Architecture & UI System Craft"]'::jsonb, '{"assignment":"Wireframing multi-component lab implementation","items":["Interactive Wireframing intermediate build"]}'::jsonb, 2),
      (v_course_id, 'Integration Across User Research, Wireframing, Design Systems', 'Structured module covering core concepts, guided labs, and practical builds.', '["Connecting Design Systems, Prototyping, Accessibility end-to-end cleanly","Build interactive prototypes ready for handoff.","Applying Accessible Design in realistic scenarios"]'::jsonb, '{"assignment":"UI / UX integration & code-review lab","items":["Integrated User Research + Wireframing project sprint"]}'::jsonb, 3),
      (v_course_id, 'UI / UX Capstone & Interview Readiness', 'Structured module covering core concepts, guided labs, and practical builds.', '["End-to-end capstone showcasing Information Architecture, UI System Craft, Accessible Design, Interactive Prototyping","Repository cleanup, README documentation & architecture walkthrough","Mock technical Q&A covering User Research, Wireframing, Design Systems decisions"]'::jsonb, '{"assignment":"Interactive Prototyping review & technical Q&A prep","items":["UI / UX Production Capstone Build"]}'::jsonb, 4);
  END IF;

END $$;
