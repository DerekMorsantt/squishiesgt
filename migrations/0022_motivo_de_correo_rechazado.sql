-- Motivo del último correo que el servicio no aceptó ese día; vacío si el último salió bien.
ALTER TABLE correos_dia ADD COLUMN falla TEXT NOT NULL DEFAULT '';
