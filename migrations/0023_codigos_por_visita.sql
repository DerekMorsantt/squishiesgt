-- Códigos que pide cada conexión en un día, para que nadie agote los correos de todos. Se guarda una huella, no la dirección.
CREATE TABLE codigos_visita (dia TEXT NOT NULL, visita TEXT NOT NULL, cantidad INTEGER NOT NULL, PRIMARY KEY (dia, visita));
