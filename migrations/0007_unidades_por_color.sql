-- Cada color o estilo lleva su propia cuenta de unidades. Solo la caja sorpresa conserva un total.
ALTER TABLE productos ADD COLUMN estilos INTEGER NOT NULL DEFAULT 0;

-- El total que se compartía se reparte entre los colores.
UPDATE variantes SET existencias = CASE id WHEN 'oso-gummy-bear-amarillo' THEN 1 ELSE 2 END WHERE producto = 'oso-gummy-bear';
UPDATE variantes SET existencias = 6 WHERE producto IN ('colcha-squishy', 'marshmallow-crunchy', 'almohada-crunchy');
UPDATE variantes SET existencias = 4 WHERE producto = 'cupcake-squishy';
UPDATE variantes SET existencias = 3 WHERE producto IN ('bola-de-frutas', 'frappe-squishy', 'nice-can');
UPDATE productos SET existencias_totales = NULL WHERE slug <> 'caja-sorpresa';
