-- Medusa, gatito y set de crema; sandía y uva en la bola de frutas. Solo lo recién llegado queda como nuevo.
UPDATE productos SET nuevo = 0;

INSERT INTO productos (slug, nombre, descripcion, categoria, tipos, aviso, portada, nuevo) VALUES
('medusa-squishy', 'Medusa Squishy', 'Medusa transparente con corazones brillantes en su interior y tentáculos flexibles.', 'animales', '["needoh"]', '', 'productos/medusa.webp', 1),
('gatito-squishy', 'Gatito Squishy', 'Gatito redondo y translúcido, con carita sonriente, para apretar y soltar.', 'animales', '["needoh"]', '', 'productos/gatito.webp', 1),
('set-kathy-kelly', 'Set de Crema y Labios Kathy Kelly', 'Crema de manos con aroma suave y dos mascarillas para labios, en caja con diseño de perritos.', 'otros', '[]', 'Solo para uso externo.', 'productos/set-kathy-kelly.webp', 1);

INSERT INTO variantes (id, producto, nombre, precio, existencias, fotos, orden) VALUES
('medusa-squishy-morada', 'medusa-squishy', 'Morada', 2500, 3, '["productos/medusa-morada.webp","productos/medusa.webp"]', 0),
('medusa-squishy-verde', 'medusa-squishy', 'Verde', 2500, 3, '["productos/medusa-verde.webp","productos/medusa.webp"]', 1),
('medusa-squishy-rosada', 'medusa-squishy', 'Rosada', 2500, 3, '["productos/medusa-rosada.webp","productos/medusa.webp"]', 2),
('medusa-squishy-naranja', 'medusa-squishy', 'Naranja', 2500, 3, '["productos/medusa-naranja.webp","productos/medusa.webp"]', 3),
('gatito-squishy-amarillo', 'gatito-squishy', 'Amarillo', 2500, 4, '["productos/gatito-amarillo.webp","productos/gatito.webp"]', 0),
('gatito-squishy-rosado', 'gatito-squishy', 'Rosado', 2500, 4, '["productos/gatito-rosado.webp","productos/gatito.webp"]', 1),
('gatito-squishy-morado', 'gatito-squishy', 'Morado', 2500, 4, '["productos/gatito-morado.webp","productos/gatito.webp"]', 2),
('set-kathy-kelly', 'set-kathy-kelly', '', 2500, 12, '["productos/set-kathy-kelly.webp"]', 0),
('bola-de-frutas-sandia', 'bola-de-frutas', 'Sandía', 2500, 3, '["productos/bola-de-frutas-sandia.webp","productos/bola-de-frutas.webp"]', 4),
('bola-de-frutas-uva', 'bola-de-frutas', 'Uva', 2500, 3, '["productos/bola-de-frutas-uva.webp","productos/bola-de-frutas.webp"]', 5);

UPDATE variantes SET fotos = '["productos/bola-de-frutas-pitahaya.webp","productos/bola-de-frutas-pitahaya-2.webp","productos/bola-de-frutas.webp"]' WHERE id = 'bola-de-frutas-pitahaya';
