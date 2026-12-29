-- Queso tipo vaselina, aparte del de espuma.
INSERT INTO productos (slug, nombre, descripcion, categoria, tipos, aviso, portada, nuevo) VALUES
('queso-vaselina', 'Queso de Vaselina Squishy', 'Cubo de queso con agujeros, tipo vaselina, para apretar y soltar.', 'comida', '["vaselina"]', 'Este producto no es comestible.', 'productos/queso-vaselina.webp', 1);

INSERT INTO variantes (id, producto, nombre, precio, existencias, fotos, orden) VALUES
('queso-vaselina', 'queso-vaselina', '', 2500, 10, '["productos/queso-vaselina.webp"]', 0);
