-- Kits de slime y de pasteles, y el set Kathy Kelly en dos estilos: Snoopy y Hello Kitty.
INSERT INTO productos (slug, nombre, descripcion, categoria, tipos, aviso, portada, nuevo) VALUES
('kit-slime', 'Kit para Hacer Slime', 'Haz tu propio slime y aprende cómo se hace. Incluye goma, activador, brillantina, paleta e instructivo, para que lo personalices a tu gusto.', 'otros', '[]', 'Este producto no es comestible. Contiene piezas pequeñas. No apto para menores de 3 años.', 'productos/kit-slime.webp', 1),
('kit-pasteles', 'Kit para Armar Pasteles', 'Arma tus propios pasteles de juguete con tu creatividad. Incluye slime, foamy moldeable, bandejas, una fresa y tres bolitas tipo chocolate para decorar.', 'otros', '[]', 'Este producto no es comestible. Contiene piezas pequeñas. No apto para menores de 3 años.', 'productos/kit-pasteles.webp', 1);

INSERT INTO variantes (id, producto, nombre, precio, existencias, fotos, orden) VALUES
('kit-slime-verde', 'kit-slime', 'Verde', 2500, 4, '["productos/kit-slime-verde.webp","productos/kit-slime.webp"]', 0),
('kit-slime-rosado', 'kit-slime', 'Rosado', 2500, 4, '["productos/kit-slime-rosado.webp","productos/kit-slime.webp"]', 1),
('kit-slime-celeste', 'kit-slime', 'Celeste y morado', 2500, 4, '["productos/kit-slime-celeste.webp","productos/kit-slime.webp"]', 2),
('kit-pasteles', 'kit-pasteles', '', 2500, 12, '["productos/kit-pasteles.webp","productos/kit-pasteles-piezas.webp"]', 0),
('set-kathy-kelly-hello-kitty', 'set-kathy-kelly', 'Hello Kitty', 2500, 12, '["productos/set-hello-kitty.webp","productos/set-kathy-kelly.webp"]', 1);

UPDATE variantes SET nombre = 'Snoopy', fotos = '["productos/set-snoopy.webp","productos/set-kathy-kelly.webp"]' WHERE id = 'set-kathy-kelly';
UPDATE productos SET estilos = 1, descripcion = 'Crema para manos con aroma y dos bálsamos para labios, en caja lista para regalar. Elige Snoopy o Hello Kitty.' WHERE slug = 'set-kathy-kelly';
