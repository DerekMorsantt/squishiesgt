-- Capibara.
INSERT INTO productos (slug, nombre, descripcion, categoria, tipos, aviso, portada, nuevo) VALUES
('capibara-squishy', 'Capibara Squishy', 'Capibara sentado de color café claro, suave para apretar y soltar.', 'animales', '["espuma"]', '', 'productos/capibara.webp', 1);

INSERT INTO variantes (id, producto, nombre, precio, existencias, fotos, orden) VALUES
('capibara-squishy', 'capibara-squishy', '', 2500, 12, '["productos/capibara.webp"]', 0);
