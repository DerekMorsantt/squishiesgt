-- Conejito, bao y barra de frutas, con sus colores.
INSERT INTO productos (slug, nombre, descripcion, categoria, tipos, aviso, portada, nuevo) VALUES
('conejito-squishy', 'Conejito Squishy', 'Conejito redondo relleno de brillos, con orejitas transparentes, para apretar y soltar.', 'animales', '["needoh"]', '', 'productos/conejito.webp', 1),
('bao-squishy', 'Bao Squishy', 'Panecito bao con carita sonriente, en colores lisos o relleno de brillos dorados o rojos.', 'comida', '["needoh"]', 'Este producto no es comestible.', 'productos/bao.webp', 1),
('barra-de-frutas', 'Barra de Frutas Squishy', 'Barra translúcida con rodajas de fruta de juguete en su interior, para apretar y soltar.', 'comida', '["needoh"]', 'Este producto no es comestible.', 'productos/barra-frutas.webp', 1);

INSERT INTO variantes (id, producto, nombre, precio, existencias, fotos, orden) VALUES
('conejito-squishy-morado', 'conejito-squishy', 'Morado', 2500, 4, '["productos/conejito-morado.webp","productos/conejito.webp"]', 0),
('conejito-squishy-verde', 'conejito-squishy', 'Verde', 2500, 4, '["productos/conejito-verde.webp","productos/conejito.webp"]', 1),
('conejito-squishy-amarillo', 'conejito-squishy', 'Amarillo', 2500, 4, '["productos/conejito-amarillo.webp","productos/conejito.webp"]', 2),
('bao-squishy-blanco', 'bao-squishy', 'Blanco', 2500, 3, '["productos/bao-blanco.webp","productos/bao.webp"]', 0),
('bao-squishy-amarillo', 'bao-squishy', 'Amarillo', 2500, 3, '["productos/bao-amarillo.webp","productos/bao.webp"]', 1),
('bao-squishy-dorado', 'bao-squishy', 'Dorado brillante', 2500, 3, '["productos/bao-dorado.webp","productos/bao.webp"]', 2),
('bao-squishy-rojo', 'bao-squishy', 'Rojo brillante', 2500, 3, '["productos/bao-rojo.webp","productos/bao.webp"]', 3),
('barra-de-frutas-sandia', 'barra-de-frutas', 'Sandía', 2500, 3, '["productos/barra-frutas-sandia.webp","productos/barra-frutas.webp"]', 0),
('barra-de-frutas-sandia-turquesa', 'barra-de-frutas', 'Sandía turquesa', 2500, 3, '["productos/barra-frutas-sandia-turquesa.webp","productos/barra-frutas.webp"]', 1),
('barra-de-frutas-kiwi', 'barra-de-frutas', 'Kiwi', 2500, 3, '["productos/barra-frutas-kiwi.webp","productos/barra-frutas.webp"]', 2),
('barra-de-frutas-guayaba', 'barra-de-frutas', 'Guayaba', 2500, 3, '["productos/barra-frutas-guayaba.webp","productos/barra-frutas.webp"]', 3);

UPDATE productos SET estilos = 1 WHERE slug = 'barra-de-frutas';
