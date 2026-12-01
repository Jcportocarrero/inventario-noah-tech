-- Inserta 30 proveedores ficticios para pruebas.
-- Ejecutar despues de 08_modulo_proveedores.sql.
-- Los RUC se dejan en NULL para no usar identificaciones reales.
-- Es seguro volver a ejecutar: los nombres ya existentes se omiten.

insert into public.proveedores (razon_social, ruc, contacto, direccion, sitio_web, activo)
select datos.razon_social, null, datos.contacto, datos.direccion, datos.sitio_web, true
from (values
  ('Andina Digital S.A.C.', 'ventas01@example.com', 'Av. Tecnología 101, Lima', 'https://proveedor-demo-01.example'),
  ('Byte Norte S.A.C.', 'ventas02@example.com', 'Jr. Innovación 202, Trujillo', 'https://proveedor-demo-02.example'),
  ('Circuito Sur E.I.R.L.', 'ventas03@example.com', 'Calle del Hardware 303, Arequipa', 'https://proveedor-demo-03.example'),
  ('Nube Central S.A.C.', 'ventas04@example.com', 'Av. Digital 404, Huancayo', 'https://proveedor-demo-04.example'),
  ('Pixel Andino S.R.L.', 'ventas05@example.com', 'Jr. Redes 505, Cusco', 'https://proveedor-demo-05.example'),
  ('Tecno Costa S.A.C.', 'ventas06@example.com', 'Av. Sistemas 606, Piura', 'https://proveedor-demo-06.example'),
  ('Data Horizonte E.I.R.L.', 'ventas07@example.com', 'Calle del Servidor 707, Chiclayo', 'https://proveedor-demo-07.example'),
  ('Periféricos del Valle S.A.C.', 'ventas08@example.com', 'Jr. Componentes 808, Ica', 'https://proveedor-demo-08.example'),
  ('Enlace Pacífico S.R.L.', 'ventas09@example.com', 'Av. Conectividad 909, Tacna', 'https://proveedor-demo-09.example'),
  ('Hardware Selva S.A.C.', 'ventas10@example.com', 'Calle Electrónica 110, Iquitos', 'https://proveedor-demo-10.example'),
  ('Soluciones Quipu E.I.R.L.', 'ventas11@example.com', 'Av. Comercio 211, Lima', 'https://proveedor-demo-11.example'),
  ('Almacén Binario S.A.C.', 'ventas12@example.com', 'Jr. Circuitos 312, Trujillo', 'https://proveedor-demo-12.example'),
  ('Impulso Digital S.R.L.', 'ventas13@example.com', 'Calle Informática 413, Arequipa', 'https://proveedor-demo-13.example'),
  ('Procesa Perú S.A.C.', 'ventas14@example.com', 'Av. Procesadores 514, Cusco', 'https://proveedor-demo-14.example'),
  ('Red de Datos Andina E.I.R.L.', 'ventas15@example.com', 'Jr. Fibra Óptica 615, Piura', 'https://proveedor-demo-15.example'),
  ('Energía Byte S.A.C.', 'ventas16@example.com', 'Calle de Energía 716, Chiclayo', 'https://proveedor-demo-16.example'),
  ('Estación Gráfica S.R.L.', 'ventas17@example.com', 'Av. Diseño Digital 817, Lima', 'https://proveedor-demo-17.example'),
  ('Memoria Expandida S.A.C.', 'ventas18@example.com', 'Jr. Almacenamiento 918, Huancayo', 'https://proveedor-demo-18.example'),
  ('Pantalla Clara E.I.R.L.', 'ventas19@example.com', 'Calle Monitores 119, Ica', 'https://proveedor-demo-19.example'),
  ('Conecta Sur S.A.C.', 'ventas20@example.com', 'Av. Redes del Sur 220, Tacna', 'https://proveedor-demo-20.example'),
  ('Oficina Electrónica S.R.L.', 'ventas21@example.com', 'Jr. Ofimática 321, Lima', 'https://proveedor-demo-21.example'),
  ('Servidores del Norte S.A.C.', 'ventas22@example.com', 'Av. Centro de Datos 422, Trujillo', 'https://proveedor-demo-22.example'),
  ('Accesorios Kallpa E.I.R.L.', 'ventas23@example.com', 'Calle Periféricos 523, Cusco', 'https://proveedor-demo-23.example'),
  ('Tecnología Misti S.A.C.', 'ventas24@example.com', 'Jr. Volcán Digital 624, Arequipa', 'https://proveedor-demo-24.example'),
  ('Sistemas del Bosque S.R.L.', 'ventas25@example.com', 'Av. Tecnología Verde 725, Iquitos', 'https://proveedor-demo-25.example'),
  ('Punto de Red S.A.C.', 'ventas26@example.com', 'Calle Conexión 826, Piura', 'https://proveedor-demo-26.example'),
  ('Componentes del Sol E.I.R.L.', 'ventas27@example.com', 'Jr. Electrónica 927, Chiclayo', 'https://proveedor-demo-27.example'),
  ('Tecno Altiplano S.A.C.', 'ventas28@example.com', 'Av. Innovación 128, Puno', 'https://proveedor-demo-28.example'),
  ('Soluciones del Puerto S.R.L.', 'ventas29@example.com', 'Calle Digital 229, Callao', 'https://proveedor-demo-29.example'),
  ('Inventiva Tecnológica S.A.C.', 'ventas30@example.com', 'Jr. Tecnología 330, Ayacucho', 'https://proveedor-demo-30.example')
) as datos(razon_social, contacto, direccion, sitio_web)
where not exists (
  select 1
  from public.proveedores existente
  where existente.razon_social = datos.razon_social
);
