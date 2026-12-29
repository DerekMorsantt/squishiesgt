-- Descuento y recargo de cada pedido, y la caja sorpresa.
ALTER TABLE pedidos ADD COLUMN descuento INTEGER NOT NULL DEFAULT 0;
ALTER TABLE pedidos ADD COLUMN recargo INTEGER NOT NULL DEFAULT 0;

INSERT INTO productos (slug, nombre, descripcion, categoria, tipos, edad, aviso, portada, destacado, nuevo, existencias_totales) VALUES
('caja-sorpresa', 'Caja Sorpresa', 'Una caja con squishies secretos. Tú eliges el monto y descubres qué te tocó cuando la abras.', 'objetos', '[]', '', 'Puede contener piezas pequeñas. No apto para menores de 3 años.', 'productos/caja-sorpresa.webp', 0, 0, 1000);

INSERT INTO variantes (id, producto, nombre, precio, existencias, fotos, orden) VALUES
('caja-sorpresa-50', 'caja-sorpresa', 'Q50', 5000, 1000, '["productos/caja-sorpresa.webp"]', 0),
('caja-sorpresa-100', 'caja-sorpresa', 'Q100', 10000, 1000, '["productos/caja-sorpresa.webp"]', 1),
('caja-sorpresa-150', 'caja-sorpresa', 'Q150', 15000, 1000, '["productos/caja-sorpresa.webp"]', 2),
('caja-sorpresa-200', 'caja-sorpresa', 'Q200', 20000, 1000, '["productos/caja-sorpresa.webp"]', 3);

-- La caja no cuesta por sí misma: el costo es el de los squishies que se ponen dentro.
UPDATE productos SET costo = 0 WHERE slug = 'caja-sorpresa';
