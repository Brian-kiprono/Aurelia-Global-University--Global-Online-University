-- ============================================================================
-- AURELIA GLOBAL UNIVERSITY — DEVELOPMENT SEED DATA
-- Sample data is explicitly marked `is_sample = TRUE` so production institutions
-- can cleanly inspect, replace, or purge demonstration courses.
-- ============================================================================

INSERT INTO public.categories (id, name, slug, description, sort_order) VALUES
  ('11111111-1111-4111-8111-111111111101', 'Computer Science', 'computer-science', 'Foundations of computation, algorithms, and systems engineering.', 1),
  ('11111111-1111-4111-8111-111111111102', 'Artificial Intelligence', 'artificial-intelligence', 'Machine learning theory, neural architectures, and applied AI.', 2),
  ('11111111-1111-4111-8111-111111111103', 'Data Science', 'data-science', 'Statistical modeling, causal inference, and data engineering.', 3),
  ('11111111-1111-4111-8111-111111111104', 'Cybersecurity', 'cybersecurity', 'Network defense, applied cryptography, and secure architecture.', 4),
  ('11111111-1111-4111-8111-111111111105', 'Cloud & Software Engineering', 'software-engineering', 'Full-stack architecture, distributed cloud systems, and DevOps.', 5),
  ('11111111-1111-4111-8111-111111111106', 'Business & Leadership', 'business-leadership', 'Global strategy, financial literacy, digital marketing, and communication.', 6)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.learning_paths (id, slug, title, description, objectives, estimated_hours, is_published) VALUES
  ('22222222-2222-4222-8222-222222222201', 'full-stack-web-engineering', 'Full-Stack Web Engineering', 'Master modern computer science foundations, full-stack TypeScript architecture, and cloud deployment.', ARRAY['Design relational PostgreSQL schemas','Build accessible React & TypeScript web applications','Deploy scalable cloud services'], 72, TRUE),
  ('22222222-2222-4222-8222-222222222202', 'applied-ai-data-science', 'Applied AI & Data Science', 'Progress from probability and statistical analytics into deep neural architectures.', ARRAY['Perform statistical inference and modeling','Train and evaluate neural networks','Communicate analytical findings clearly'], 84, TRUE),
  ('22222222-2222-4222-8222-222222222203', 'enterprise-cybersecurity-cloud', 'Enterprise Cybersecurity & Cloud', 'Build resilient cloud infrastructure protected by zero-trust security controls.', ARRAY['Implement cryptographic authentication','Audit cloud networks and threat models','Design fault-tolerant cloud systems'], 60, TRUE),
  ('22222222-2222-4222-8222-222222222204', 'global-business-leadership', 'Global Business & Digital Leadership', 'Develop executive financial literacy, global operations strategy, and persuasive communication.', ARRAY['Interpret corporate financial statements','Build measurable digital growth strategies','Lead cross-cultural teams effectively'], 48, TRUE)
ON CONFLICT (slug) DO NOTHING;
