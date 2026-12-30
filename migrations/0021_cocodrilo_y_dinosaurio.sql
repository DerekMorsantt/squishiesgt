INSERT INTO productos (slug, nombre, descripcion, categoria, tipos, aviso, portada, nuevo, tamano) VALUES
('cocodrilo-squishy', 'Cocodrilo Squishy', 'Cocodrilo verde con pancita amarilla y escamas en relieve, que cruje al apretarlo.', 'animales', '["crunch"]', '', 'productos/cocodrilo.webp', 1, 80),
('dinosaurio-squishy', 'Dinosaurio Squishy', 'Dinosaurio sonriente con mejillas sonrojadas y picos rosados, que cruje al apretarlo.', 'animales', '["crunch"]', '', 'productos/dinosaurio.webp', 1, 80);

INSERT INTO variantes (id, producto, nombre, precio, existencias, fotos, orden) VALUES
('cocodrilo-squishy', 'cocodrilo-squishy', '', 2500, 12, '["productos/cocodrilo.webp","productos/cocodrilo-lado.webp"]', 0),
('dinosaurio-squishy-turquesa', 'dinosaurio-squishy', 'Turquesa', 2500, 4, '["productos/dinosaurio-turquesa.webp","productos/dinosaurio-turquesa-lado.webp","productos/dinosaurio.webp"]', 0),
('dinosaurio-squishy-rosado', 'dinosaurio-squishy', 'Rosado', 2500, 4, '["productos/dinosaurio-rosado.webp","productos/dinosaurio.webp"]', 1),
('dinosaurio-squishy-amarillo', 'dinosaurio-squishy', 'Amarillo', 2500, 4, '["productos/dinosaurio-amarillo.webp","productos/dinosaurio.webp"]', 2);
