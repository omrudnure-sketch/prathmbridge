-- 0008: Add comprehensive AI & Machine Learning course and syllabus modules

DO $$
DECLARE
  v_course_id uuid;
BEGIN
  INSERT INTO public.courses (
    title, slug, short_description, full_description, category,
    duration, eligibility, skill_level, course_image, technologies,
    learning_outcomes, featured, status, display_order
  ) VALUES (
    'AI & Machine Learning',
    'ai-and-machine-learning',
    'Python for AI, Supervised & Unsupervised ML, Neural Networks & Model Deployment.',
    'Comprehensive applied AI & Machine Learning program guiding students from Python scientific computing and dataset preparation to training, evaluating, and deploying production-ready ML and deep learning models.',
    'Other Specialized Courses',
    '12 Weeks · Live + Applied Labs',
    'College students & graduates (basic programming familiarity helpful)',
    'Beginner to Intermediate',
    '/images/courses/ai-and-machine-learning.svg',
    ARRAY['Python', 'NumPy & Pandas', 'Scikit-Learn', 'Supervised & Unsupervised ML', 'Neural Networks (PyTorch)', 'FastAPI Model Serving']::text[],
    '{"objectives":["Build clean data preprocessing, feature engineering, and validation pipelines in Python without data leakage.","Train, tune, and evaluate regression, classification, clustering, and ensemble ML models systematically.","Implement multi-layer neural networks and transfer learning workflows in PyTorch for text and vision tasks.","Package trained ML pipelines behind tested REST APIs ready for real-world portfolio demonstrations."],"skills":["Supervised & Unsupervised ML","Feature Engineering & Validation","Deep Learning Fundamentals","ML Model Evaluation & Serving"]}'::jsonb,
    true,
    'published',
    23
  ) ON CONFLICT (slug) DO NOTHING;

  SELECT id INTO v_course_id FROM public.courses WHERE slug = 'ai-and-machine-learning';
  IF v_course_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.course_modules WHERE course_id = v_course_id) THEN
    INSERT INTO public.course_modules (course_id, module_title, module_description, lecture_topics, projects, display_order) VALUES
      (
        v_course_id,
        'Module 1: Python Scientific Stack, Math Intuition & Data Preparation',
        'Build fluency with Python, linear algebra/probability intuition, and structured data preparation without leakage.',
        '["Python data workflows, NumPy vectorized computation, and matrix operations","Exploratory data analysis, missing-value handling, and encoding in Pandas","Probability, Bayes intuition, gradients, and train/validation/test splitting","Feature scaling, outlier checks, and reproducible Git experiment tracking"]'::jsonb,
        '{"assignment":"End-to-end data cleaning & feature engineering pipeline with automated assertions","items":["Student Performance & Placement Feature Pipeline Lab"]}'::jsonb,
        1
      ),
      (
        v_course_id,
        'Module 2: Supervised Learning, Ensembles & Model Evaluation',
        'Train, benchmark, and tune classical regression, classification, and tree-ensemble algorithms in Scikit-Learn.',
        '["Linear & Logistic Regression, gradient descent, and L1/L2 regularization","Decision Trees, Random Forests, and Gradient Boosting architectures","Cross-validation, bias-variance diagnosis, and Scikit-Learn pipeline tuning","Evaluation metrics in practice: Precision, Recall, F1, ROC-AUC, PR curves & RMSE"]'::jsonb,
        '{"assignment":"Benchmark linear baselines against tuned Random Forest & Gradient Boosted ensembles","items":["Multi-Class Risk Scoring & Churn Prediction Engine"]}'::jsonb,
        2
      ),
      (
        v_course_id,
        'Module 3: Unsupervised Learning & Neural Networks in PyTorch',
        'Explore clustering, dimensionality reduction, and training deep neural networks from scratch.',
        '["K-Means clustering, DBSCAN, PCA dimensionality reduction & anomaly detection","Perceptrons, activations, loss functions, backpropagation & autograd in PyTorch","Training stability: Dropout, Batch Normalization, learning-rate schedules & Adam","Introductory CNNs for computer vision and embeddings for NLP classification"]'::jsonb,
        '{"assignment":"Implement and diagnose a multi-layer PyTorch neural network on benchmark datasets","items":["Customer Segmentation & Visual Pattern Classifier"]}'::jsonb,
        3
      ),
      (
        v_course_id,
        'Module 4: Applied NLP, Model Deployment & Capstone Defense',
        'Serve trained ML models through production HTTP APIs, validate edge cases, and prepare for ML interviews.',
        '["Text tokenization, TF-IDF baselines, sentence embeddings & fine-tuning workflows","Model serialization, Pydantic schema validation & FastAPI inference endpoints","Checking latency budgets, prediction edge cases, data drift & ethical bias checks","End-to-end capstone architecture presentation and ML technical interview Q&A"]'::jsonb,
        '{"assignment":"Expose trained ML pipeline as a documented FastAPI inference service with tests","items":["Production Deployed AI & Machine Learning Capstone Build"]}'::jsonb,
        4
      );
  END IF;
END $$;
