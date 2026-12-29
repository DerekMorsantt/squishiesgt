INSERT INTO productos (slug, nombre, descripcion, categoria, tipos, edad, aviso, portada, destacado, existencias_totales) VALUES
('oso-gummy-bear', 'Oso Gummy Bear', 'Oso transparente con figuras de frutas de colores en su interior. Incluye caja.', 'animales', '["needoh"]', '3+', 'Contiene piezas pequeñas. No apto para menores de 3 años.', 'productos/oso-gummy.webp', 1, 5),
('vaca-pinch-toy', 'Vaca Pinch Toy', 'Vaca blanca con manchas negras, para apretar y estirar. Incluye caja.', 'animales', '["espuma"]', '3+', 'Este producto no es comestible.', 'productos/ternera.webp', 1, NULL),
('cerezas-squishy', 'Cerezas Squishy', 'Par de cerezas suaves con tallo y hoja. Incluye caja.', 'comida', '["espuma"]', '3+', 'Contiene piezas pequeñas. No apto para menores de 3 años.', 'productos/cerezas.webp', 1, NULL),
('barra-de-chocolate-squishy', 'Barra de Chocolate Squishy', 'Squishy muy suave con forma de barra de chocolate.', 'comida', '["espuma"]', '6+', 'Este producto no es comestible. Contiene piezas pequeñas. No apto para menores de 3 años.', 'productos/chocolate.webp', 1, NULL);

INSERT INTO variantes (id, producto, nombre, precio, existencias, fotos, orden) VALUES
('oso-gummy-bear-rosa', 'oso-gummy-bear', 'Rosa', 2500, 5, '["productos/oso-gummy-rosa.webp","productos/oso-gummy.webp"]', 0),
('oso-gummy-bear-celeste', 'oso-gummy-bear', 'Celeste', 2500, 5, '["productos/oso-gummy-celeste.webp","productos/oso-gummy.webp"]', 1),
('oso-gummy-bear-amarillo', 'oso-gummy-bear', 'Amarillo', 2500, 5, '["productos/oso-gummy-amarillo.webp","productos/oso-gummy.webp"]', 2),
('vaca-pinch-toy', 'vaca-pinch-toy', '', 7500, 2, '["productos/ternera.webp"]', 0),
('cerezas-squishy', 'cerezas-squishy', '', 5000, 3, '["productos/cerezas.webp"]', 0),
('barra-de-chocolate-squishy', 'barra-de-chocolate-squishy', '', 2500, 11, '["productos/chocolate.webp"]', 0);
