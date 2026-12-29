-- Cerdito en dos colores y corazón en tres.
INSERT INTO productos (slug, nombre, descripcion, categoria, tipos, aviso, portada, nuevo) VALUES
('cerdito-squishy', 'Cerdito Squishy', 'Carita de cerdito con mejillas sonrojadas, suave para apretar y soltar.', 'animales', '["needoh"]', '', 'productos/cerdito.webp', 1),
('corazon-squishy', 'Corazón Squishy', 'Corazón transparente con diseño impreso al frente, para apretar y soltar.', 'objetos', '["needoh"]', '', 'productos/corazon.webp', 1);

INSERT INTO variantes (id, producto, nombre, precio, existencias, fotos, orden) VALUES
('cerdito-squishy-rosado', 'cerdito-squishy', 'Rosado', 2500, 6, '["productos/cerdito-rosado.webp","productos/cerdito.webp"]', 0),
('cerdito-squishy-blanco', 'cerdito-squishy', 'Blanco', 2500, 6, '["productos/cerdito-blanco.webp","productos/cerdito.webp"]', 1),
('corazon-squishy-turquesa', 'corazon-squishy', 'Turquesa', 2500, 4, '["productos/corazon-turquesa.webp","productos/corazon.webp"]', 0),
('corazon-squishy-morado', 'corazon-squishy', 'Morado', 2500, 4, '["productos/corazon-morado.webp","productos/corazon.webp"]', 1),
('corazon-squishy-rosado', 'corazon-squishy', 'Rosado', 2500, 4, '["productos/corazon-rosado.webp","productos/corazon.webp"]', 2);
