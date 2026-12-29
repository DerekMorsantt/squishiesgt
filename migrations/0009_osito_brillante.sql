-- Osito con brillos, en cuatro colores.
INSERT INTO productos (slug, nombre, descripcion, categoria, tipos, aviso, portada, nuevo) VALUES
('osito-brillante', 'Osito Brillante Squishy', 'Osito transparente lleno de brillos de colores, para apretar y soltar.', 'animales', '["needoh"]', '', 'productos/osito-brillante.webp', 1);

INSERT INTO variantes (id, producto, nombre, precio, existencias, fotos, orden) VALUES
('osito-brillante-morado', 'osito-brillante', 'Morado', 2500, 3, '["productos/osito-brillante-morado.webp","productos/osito-brillante.webp"]', 0),
('osito-brillante-celeste', 'osito-brillante', 'Celeste', 2500, 3, '["productos/osito-brillante-celeste.webp","productos/osito-brillante.webp"]', 1),
('osito-brillante-rosado', 'osito-brillante', 'Rosado', 2500, 3, '["productos/osito-brillante-rosado.webp","productos/osito-brillante.webp"]', 2),
('osito-brillante-amarillo', 'osito-brillante', 'Amarillo', 2500, 3, '["productos/osito-brillante-amarillo.webp","productos/osito-brillante.webp"]', 3);
