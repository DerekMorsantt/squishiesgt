-- Chocolate oscuro de ocho cuadros.
INSERT INTO productos (slug, nombre, descripcion, categoria, tipos, aviso, portada, nuevo) VALUES
('chocolate-oscuro-squishy', 'Chocolate Oscuro Squishy', 'Tableta de chocolate oscuro de ocho cuadros, para apretar y soltar. Es un juguete, no contiene chocolate.', 'comida', '["needoh"]', 'Este producto no es comestible.', 'productos/chocolate-oscuro.webp', 1);

INSERT INTO variantes (id, producto, nombre, precio, existencias, fotos, orden) VALUES
('chocolate-oscuro-squishy', 'chocolate-oscuro-squishy', '', 2500, 12, '["productos/chocolate-oscuro.webp"]', 0);
