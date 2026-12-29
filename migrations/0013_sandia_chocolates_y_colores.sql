-- Sandía, Kit Kat y Snickers; oso morado y gatito turquesa.
INSERT INTO productos (slug, nombre, descripcion, categoria, tipos, aviso, portada, nuevo) VALUES
('rebanada-de-sandia', 'Rebanada de Sandía Squishy', 'Rebanada de sandía brillante con semillas en relieve, para apretar y soltar.', 'comida', '["needoh"]', 'Este producto no es comestible.', 'productos/sandia.webp', 1),
('kit-kat-squishy', 'Kit Kat Chunky Squishy', 'Squishy suave con forma de barra de Kit Kat Chunky. Es un juguete, no contiene chocolate.', 'comida', '["espuma"]', 'Este producto no es comestible.', 'productos/kit-kat.webp', 1),
('snickers-squishy', 'Snickers Squishy', 'Squishy suave con forma de barra de Snickers. Es un juguete, no contiene chocolate.', 'comida', '["espuma"]', 'Este producto no es comestible.', 'productos/snickers.webp', 1);

INSERT INTO variantes (id, producto, nombre, precio, existencias, fotos, orden) VALUES
('rebanada-de-sandia', 'rebanada-de-sandia', '', 2500, 12, '["productos/sandia.webp"]', 0),
('kit-kat-squishy', 'kit-kat-squishy', '', 2500, 12, '["productos/kit-kat.webp"]', 0),
('snickers-squishy', 'snickers-squishy', '', 2500, 12, '["productos/snickers.webp"]', 0),
('oso-gummy-bear-morado', 'oso-gummy-bear', 'Morado', 2500, 2, '["productos/oso-gummy-morado.webp","productos/oso-gummy.webp"]', 3),
('gatito-squishy-turquesa', 'gatito-squishy', 'Turquesa', 2500, 4, '["productos/gatito-turquesa.webp","productos/gatito.webp"]', 3);
