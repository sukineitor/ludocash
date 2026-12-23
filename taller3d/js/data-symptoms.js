// Síntomas y causas. Cada causa: [pieza, peso, por qué, cómo confirmarlo]. Solo se muestran las piezas que tiene el vehículo.
// r: riesgo 3 = detente, 2 = ve al taller pronto, 1 = puedes seguir con cuidado.
export const SYMPTOMS = [
  { id: 'no-enciende', n: 'No enciende', k: 'arranca prende muerta muerto clic click encender arranque motor gira bateria', r: 1, tip: 'Si no gira, piensa en electricidad. Si gira pero no prende, falta chispa o combustible.', c: [
    ['bateria', 34, 'Es la causa más frecuente: sin energía no hay giro ni chispa.', 'Mide 12,4 V o más en reposo. Si las luces se apagan al arrancar, está descargada.'],
    ['bujias', 20, 'Sin chispa la mezcla no se enciende.', 'Usa un probador de chispa: debe verse azul y fuerte. Una bujía mojada confirma que falta chispa.'],
    ['arrancador', 14, 'Si suena un clic y no gira, falla el motor de arranque o su solenoide.', 'Con batería buena, comprueba que lleguen 12 V al solenoide.'],
    ['carburador', 14, 'La gasolina vieja tapa los chicleres.', 'Abre el dren de la cuba sobre un recipiente: debe salir gasolina limpia.'],
    ['bomba_comb', 14, 'Sin presión no hay inyección.', 'Al dar contacto debe zumbar 2 segundos.'],
    ['calentadores', 16, 'En frío, el diésel no enciende sin precalentar.', 'Mide 0,5–2 Ω en cada una.'],
    ['filtro_comb', 9, 'Un filtro tapado o con aire corta el combustible.', 'Revisa la presión y si hay burbujas en la línea.'],
    ['bomba_alta', 7, 'Sin presión de riel el diésel no arranca.', 'Presión de riel mayor a 250 bar al girar.'],
    ['fusiblera', 8, 'Un fusible o relé quemado deja sin bomba o encendido.', 'Prueba el fusible e intercambia el relé por uno igual.'],
    ['m_cdi', 8, 'Si el CDI falla, no ordena la chispa.', 'Prueba con otro CDI igual tras descartar bujía y bobina.'],
    ['m_encendido', 6, 'La chapa puede no cerrar contacto.', 'Mueve la llave: si las luces parpadean, es la chapa.'],
    ['bobinas', 8, 'Sin bobina no hay alto voltaje.', 'Mide la resistencia o intercámbiala.'],
    ['m_grifo', 5, 'El grifo puede estar cerrado o tapado.', 'Ponlo en RES y espera un minuto.'],
    ['distribucion', 5, 'Si gira más rápido y suave de lo normal, pudo romperse la correa.', 'No insistas: revisa la correa por la tapa superior.']] },
  { id: 'pierde-fuerza', n: 'Pierde fuerza', k: 'potencia jala debil subida lento acelerar no corre ahoga', r: 2, tip: 'Anota si falla en subida, en caliente o en altas rpm: cada caso apunta a algo distinto.', c: [
    ['filtro_aire', 24, 'Con menos aire hay menos potencia.', 'Mira el filtro a contraluz.'],
    ['bujias', 18, 'Chispa débil bajo carga.', 'Revisa color y luz del electrodo.'],
    ['filtro_comb', 16, 'Restringe el flujo cuando más se necesita.', 'Mide la presión acelerando.'],
    ['embrague', 16, 'Si suben las rpm pero no la velocidad, patina.', 'Acelera en marcha alta a baja velocidad.'],
    ['turbo', 15, 'Menos sobrepresión, menos fuerza.', 'Revisa mangueras y mide la presión.'],
    ['intercooler', 10, 'Una fuga deja escapar el aire comprimido.', 'Busca aceite o silbido en las uniones.'],
    ['carburador', 14, 'Chicler tapado o mezcla pobre.', 'Si mejora con el cebador, está pobre.'],
    ['inyectores', 11, 'Inyectores sucios entregan menos.', 'Limpieza y comparación en banco.'],
    ['catalizador', 10, 'Tapado, impide salir los gases.', 'El vacío cae al sostener 2500 rpm.'],
    ['m_valvulas', 12, 'Una válvula sin holgura pierde compresión.', 'Calibra en frío.'],
    ['m_piston', 9, 'Anillos gastados reducen la compresión.', 'Mide compresión en seco y con aceite.'],
    ['pistones', 7, 'Anillos gastados reducen la compresión.', 'Mide compresión en cada cilindro.'],
    ['m_kit', 6, 'Una cadena muy tensa o seca roba fuerza.', 'Mide el juego y lubrica.'],
    ['sensor_o2', 5, 'Una mala lectura altera la mezcla.', 'Lee los datos con escáner.']] },
  { id: 'vibra-frenar', n: 'Vibra al frenar', k: 'tiembla timon volante pedal freno temblor frenada', r: 2, tip: 'Si tiembla el timón, el problema está adelante. Si tiembla el asiento, atrás.', c: [
    ['discos_del', 42, 'Un disco alabeado o de espesor desigual empuja las pastillas.', 'Reloj comparador: alabeo menor a 0,10 mm.'],
    ['pastillas', 18, 'Depósitos o desgaste desigual.', 'Compara el espesor entre ambos lados.'],
    ['freno_post', 14, 'Un tambor ovalado o disco trasero alabeado se siente en el asiento.', 'Frena suave con el freno de mano a baja velocidad en lugar despejado.'],
    ['calipers', 12, 'Un pistón trabado calienta y deforma el disco.', 'Compara la temperatura de las ruedas.'],
    ['terminales', 10, 'El juego en la dirección amplifica el temblor.', 'Mueve la rueda a las 3 y 9.'],
    ['brazos', 8, 'Bujes vencidos dejan mover la rueda al frenar.', 'Busca caucho rajado.'],
    ['m_rodajes_dir', 14, 'Con juego se siente un clonc al frenar.', 'Aprieta el freno y empuja la moto.'],
    ['m_horquilla', 10, 'Barras flojas o torcidas.', 'Revisa pernos y alineación.'],
    ['rodajes', 6, 'El juego de la maza deja oscilar el disco.', 'Mueve la rueda a las 12 y 6.']] },
  { id: 'recalienta', n: 'Recalienta', k: 'temperatura hierve calienta vapor aguja sobrecalentamiento refrigerante', r: 3, tip: 'Detente y apaga el motor. No abras la tapa hasta que esté frío (30 minutos o más).', c: [
    ['deposito', 26, 'Lo primero es el nivel: sin líquido no hay enfriamiento.', 'En frío, el nivel debe estar entre MIN y MAX.'],
    ['mangueras', 14, 'Una fuga vacía el sistema.', 'Busca costras o humedad en los extremos.'],
    ['ventilador', 20, 'Si solo recalienta en tráfico, sospecha del ventilador.', 'Debe encender cerca de 95–105 °C.'],
    ['termostato', 18, 'Trabado cerrado, el líquido no llega al radiador.', 'Radiador frío con motor caliente.'],
    ['radiador', 14, 'Tapado por dentro o por fuera.', 'Busca zonas frías con termómetro infrarrojo.'],
    ['bomba_agua', 12, 'Si no circula, hierve.', 'Busca goteo en el orificio testigo.'],
    ['culata', 8, 'Un empaque quemado mete gases al refrigerante.', 'Usa el probador químico.'],
    ['correa_acc', 6, 'Si está rota, no gira la bomba.', 'Inspección visual con motor apagado.'],
    ['m_carter', 30, 'En motores por aire, el aceite es quien enfría: nivel bajo o viejo.', 'Mide el nivel y mira el color.'],
    ['m_cilindro', 16, 'Aletas tapadas con barro no disipan calor.', 'Lava entre las aletas, en frío.'],
    ['carburador', 14, 'La mezcla pobre quema más caliente.', 'Bujía blanca confirma.'],
    ['m_valvulas', 9, 'Válvulas mal calibradas retienen calor.', 'Calibra en frío.']] },
  { id: 'humo-negro', n: 'Humo negro', k: 'escape hollin rico gasta consumo gasolina', r: 1, tip: 'Humo negro es exceso de combustible o falta de aire.', c: [
    ['filtro_aire', 32, 'Sin aire suficiente, la mezcla queda rica.', 'Mira a contraluz.'],
    ['carburador', 24, 'Flotador alto o cebador trabado.', 'Bujía negra y seca.'],
    ['inyectores', 22, 'Un inyector que gotea mete combustible de más.', 'Prueba de caudal en banco.'],
    ['sensor_o2', 14, 'Una lectura errada enriquece la mezcla.', 'Señal fija en el escáner.'],
    ['turbo', 14, 'Poca sobrepresión deja diésel sin quemar.', 'Mide la presión de turbo.'],
    ['intercooler', 11, 'Fuga de aire comprimido.', 'Prueba de presión.'],
    ['bujias', 9, 'Chispa débil no quema todo.', 'Revisa electrodo y luz.'],
    ['catalizador', 6, 'Se tapa con el hollín.', 'Prueba de contrapresión.']] },
  { id: 'humo-azul', n: 'Humo azul o consume aceite', k: 'aceite quema blanco azulado gris come nivel baja', r: 2, tip: 'Azul al arrancar: sellos de válvula. Azul al acelerar: anillos.', c: [
    ['pistones', 34, 'Anillos gastados dejan subir aceite.', 'La compresión sube al agregar aceite.'],
    ['valvulas', 24, 'Sellos de válvula resecos gotean aceite.', 'Humo solo en los primeros segundos.'],
    ['m_piston', 38, 'Anillos gastados dejan subir aceite.', 'La compresión sube al agregar aceite.'],
    ['m_valvulas', 24, 'Sellos de válvula resecos.', 'Humo al arrancar tras reposo.'],
    ['turbo', 18, 'El sello del turbo pasa aceite.', 'Aceite en la manguera de salida.'],
    ['m_cilindro', 16, 'Camisa rayada u ovalada.', 'Mide con alexómetro.'],
    ['block', 10, 'Cilindros con desgaste.', 'Mide conicidad.'],
    ['carter', 9, 'Nivel excesivo o grado incorrecto.', 'Revisa la varilla.'],
    ['m_carter', 9, 'Nivel excesivo o grado incorrecto.', 'Revisa la varilla.']] },
  { id: 'humo-blanco', n: 'Humo blanco que no se va', k: 'vapor agua refrigerante dulce', r: 3, only: ['auto'], tip: 'Un poco de vapor en frío es normal. Si continúa en caliente y baja el refrigerante, apaga el motor.', c: [
    ['culata', 48, 'El empaque quemado deja entrar refrigerante al cilindro.', 'Probador de gases o burbujas en el depósito.'],
    ['calentadores', 18, 'En diésel frío, combustible sin quemar.', 'Desaparece al calentar.'],
    ['inyectores', 12, 'En diésel, mala pulverización.', 'Prueba de retorno.'],
    ['block', 8, 'Fisura interna.', 'Prueba de presión en frío.']] },
  { id: 'frena-poco', n: 'Frena poco o pedal esponjoso', k: 'freno largo hundido no frena palanca suave', r: 3, tip: 'No circules hasta resolverlo.', c: [
    ['bomba_freno', 26, 'Líquido bajo, con aire o bomba gastada.', 'Presiona 30 segundos: si baja, es la bomba.'],
    ['pastillas', 24, 'Material agotado o cristalizado.', 'Menos de 3 mm: cambiar.'],
    ['zapatas', 24, 'Desgaste o falta de regulación.', 'Mira el indicador y el recorrido.'],
    ['lineas_freno', 18, 'Una manguera hinchada o fuga absorbe la presión.', 'Alguien pisa mientras observas.'],
    ['calipers', 12, 'Pistón trabado o con fuga.', 'Humedad en el guardapolvo.'],
    ['freno_post', 10, 'Tambor o disco gastado o con grasa.', 'Mide y limpia.'],
    ['discos_del', 9, 'Disco bajo el mínimo.', 'Mide el espesor.'],
    ['abs', 5, 'Falla del módulo o de un sensor.', 'Lee códigos ABS.']] },
  { id: 'chirrido-freno', n: 'Chirrido al frenar', k: 'chilla ruido freno metal rechina', r: 2, tip: 'Un roce metálico grave significa que ya no queda material: detente.', c: [
    ['pastillas', 46, 'El avisador metálico toca el disco.', 'Mide el espesor.'], ['zapatas', 26, 'Polvo o material cristalizado.', 'Limpia y revisa.'], ['discos_del', 18, 'Surcos o borde levantado.', 'Pasa la uña con el disco frío.'], ['calipers', 12, 'Guías secas.', 'Lubrica con grasa de silicona.'], ['freno_post', 8, 'Tambor rayado.', 'Inspección al retirar la rueda.']] },
  { id: 'no-carga', n: 'Luz de batería o no carga', k: 'bateria descarga alternador voltaje luces bajas debil descargada', r: 2, tip: 'Con el motor encendido debes medir entre 13,8 y 14,6 V en la batería.', c: [
    ['alternador', 34, 'Es quien recarga la batería.', 'Menos de 13,5 V en marcha.'], ['correa_acc', 22, 'Floja o rota, no mueve el alternador.', 'Inspección con motor apagado.'], ['m_regulador', 34, 'Si falla, no carga o sobrecarga.', 'Mide a 5000 rpm.'], ['m_estator', 26, 'Bobinas quemadas no generan.', 'Mide AC en la salida.'], ['bateria', 20, 'Una batería sulfatada no retiene carga.', 'Prueba de carga.'], ['cableado', 12, 'Masa floja o consumo parásito.', 'Mide la caída de voltaje.'], ['fusiblera', 6, 'Fusible principal quemado.', 'Mide continuidad.']] },
  { id: 'ralenti', n: 'Se apaga o ralentí inestable', k: 'minimo tiembla apaga semaforo sube baja oscila relanti', r: 1, tip: 'Observa si ocurre en frío, en caliente o al encender el aire acondicionado.', c: [
    ['cuerpo_acel', 26, 'El carbón impide el paso fino de aire.', 'Mira el borde de la mariposa.'], ['carburador', 32, 'Chicler de baja tapado.', 'Mejora al mover el tornillo de ralentí.'], ['bujias', 18, 'Falla intermitente de chispa.', 'Revisa color y luz.'], ['admision', 14, 'Entra aire sin medir.', 'Prueba de humo.'], ['bobinas', 13, 'Falla un cilindro.', 'Código P030X.'], ['inyectores', 12, 'Caudal desigual.', 'Prueba en banco.'], ['m_valvulas', 14, 'Holgura fuera de rango.', 'Calibra en frío.'], ['filtro_aire', 9, 'Restricción de aire.', 'Cambia si está oscuro.'], ['m_cables', 6, 'Cable de acelerador tirante.', 'Gira el manubrio en ralentí.'], ['soportes_motor', 6, 'Si el giro es parejo pero vibra, es el soporte.', 'Observa el movimiento.']] },
  { id: 'gasta-mucho', n: 'Consume mucho combustible', k: 'gasolina gasta consumo rendimiento diesel petroleo', r: 1, tip: 'Calcula el consumo con dos tanques llenos antes de desarmar nada.', c: [
    ['neumaticos', 20, 'La presión baja aumenta la resistencia.', 'Mide en frío.'], ['filtro_aire', 20, 'Mezcla rica por falta de aire.', 'Mira a contraluz.'], ['sensor_o2', 17, 'Envejecido, enriquece la mezcla.', 'Datos en vivo del escáner.'], ['bujias', 15, 'Combustión incompleta.', 'Revisa la luz.'], ['carburador', 18, 'Nivel de cuba alto.', 'Bujía negra.'], ['inyectores', 12, 'Gotean o pulverizan mal.', 'Prueba en banco.'], ['calipers', 9, 'Freno pegado que arrastra.', 'Rueda caliente.'], ['termostato', 8, 'Motor que trabaja frío.', 'La aguja nunca llega al centro.'], ['m_kit', 8, 'Cadena seca o mal tensada.', 'Mide y lubrica.'], ['lineas_comb', 6, 'Una fuga también es consumo.', 'Busca olor o goteo.']] },
  { id: 'ruido-motor', n: 'Golpeteo o ruido en el motor', k: 'suena cascabeleo tictac golpe cadena taqueteo martilleo', r: 3, tip: 'Un golpe grave que crece al acelerar es urgente: apaga el motor.', c: [
    ['carter', 28, 'Poco aceite es lo primero que se descarta.', 'Varilla en frío y en plano.'], ['m_carter', 28, 'Poco aceite es lo primero que se descarta.', 'Mide el nivel.'], ['valvulas', 20, 'Tictac arriba: holgura excesiva.', 'Escucha con estetoscopio.'], ['m_valvulas', 24, 'Tictac arriba: holgura excesiva.', 'Calibra en frío.'], ['distribucion', 17, 'Cadena o tensor gastado.', 'Ruido los primeros segundos.'], ['m_cadenilla', 18, 'Roce lateral izquierdo.', 'Revisa el tensor.'], ['ciguenal', 13, 'Golpe grave: metales gastados.', 'Mide la presión de aceite.'], ['m_ciguenal', 14, 'Golpe grave: biela con juego.', 'Prueba de juego radial.'], ['pistones', 11, 'Campaneo en frío que baja al calentar.', 'Mide compresión.'], ['correa_acc', 8, 'Chillido o polea ruidosa.', 'Gira las poleas con el motor apagado.'], ['multiple_escape', 7, 'Tictac de escape en frío.', 'Busca hollín.'], ['m_escape', 7, 'Soplido en la culata.', 'Busca hollín.']] },
  { id: 'ruido-baches', n: 'Ruido en baches', k: 'suspension golpe clonc tac hueco crujido', r: 2, tip: 'Identifica la rueda: pasa el bache despacio con un solo lado.', c: [
    ['barra_estab', 28, 'Las bieletas son lo que más suena.', 'Muévelas a mano.'], ['amort_del', 22, 'Amortiguador vencido o base floja.', 'Prueba de rebote.'], ['brazos', 20, 'Bujes o rótulas con juego.', 'Palanca suave.'], ['amort_post', 14, 'Desgaste trasero.', 'Busca aceite en el cuerpo.'], ['m_amort', 28, 'Bujes o amortiguador vencido.', 'Rebota sentado.'], ['m_horquilla', 24, 'Poco aceite o resorte vencido.', 'Golpe seco al frenar.'], ['m_rodajes_dir', 16, 'Juego en la pipa.', 'Freno y empuja.'], ['muelles', 20, 'Bujes u hoja rota.', 'Inspección bajo el chasis.'], ['terminales', 10, 'Juego en la punta.', 'Prueba a las 3 y 9.'], ['m_basculante', 10, 'Bujes gastados.', 'Empuja de lado.'], ['eje_post', 8, 'Bujes del puente.', 'Busca caucho despegado.'], ['t_cabina', 9, 'Soldaduras o pernos flojos.', 'Revisa los apoyos.']] },
  { id: 'jala-lado', n: 'Se jala a un lado', k: 'alineacion direccion desvia tira volante chueco', r: 2, tip: 'Revisa primero la presión de las llantas.', c: [
    ['neumaticos', 36, 'Presión o desgaste desigual.', 'Mide en frío ambas.'], ['calipers', 20, 'Si jala al frenar, un cáliper está pegado.', 'Compara temperatura.'], ['terminales', 16, 'Desalineación por desgaste.', 'Mide la alineación.'], ['brazos', 14, 'Buje vencido cambia el ángulo.', 'Inspección.'], ['zapatas', 12, 'Regulación desigual entre ruedas.', 'Regula parejo.'], ['m_chasis', 12, 'Chasis o basculante doblado.', 'Alinea con cuerda.'], ['m_kit', 10, 'Rueda trasera torcida al tensar.', 'Iguala las marcas.'], ['t_eje', 14, 'Eje descentrado.', 'Mide a ambos lados.'], ['cremallera', 8, 'Desgaste interno.', 'Mide el juego.']] },
  { id: 'vibra-velocidad', n: 'Vibra a cierta velocidad', k: 'tiembla carretera 80 100 balanceo oscila', r: 2, tip: 'Si cambia al soltar el acelerador, mira la transmisión. Si no, las ruedas.', c: [
    ['neumaticos', 40, 'Falta de balanceo o deformación.', 'Balancea y mira el giro.'], ['palieres', 16, 'Vibra al acelerar.', 'Juego en la junta interna.'], ['cardan', 18, 'Cruceta con juego o desbalance.', 'Mueve a mano con ruedas calzadas.'], ['rodajes', 14, 'Zumbido y vibración.', 'Gira la rueda en el aire.'], ['terminales', 9, 'Juego de dirección.', 'Prueba a las 3 y 9.'], ['m_kit', 14, 'Puntos duros en la cadena.', 'Gira la rueda a mano.'], ['m_rodajes_dir', 10, 'Temblor del manubrio.', 'Revisa la precarga.'], ['soportes_motor', 6, 'Vibra según rpm, no velocidad.', 'Acelera detenido.']] },
  { id: 'cambios-duros', n: 'Cambios duros o rascan', k: 'marcha palanca embrague caja entra neutro primera reversa', r: 2, tip: 'Si con el motor apagado entran suaves, el problema es el embrague.', c: [
    ['embrague', 38, 'No desacopla por completo.', 'Con pedal a fondo, la marcha no debe rascar.'], ['m_cables', 26, 'Cable sin regular o deshilachado.', 'Juego libre 10–20 mm.'], ['caja', 22, 'Aceite bajo o sincronizador gastado.', 'Rasca solo una marcha.'], ['m_carter', 16, 'Aceite viejo o de grado incorrecto.', 'Cambia por JASO MA2.'], ['m_kit', 8, 'Cadena floja golpea al cambiar.', 'Mide el juego.'], ['soportes_motor', 8, 'El motor se mueve y tensa la palanca.', 'Observa al acelerar.']] },
  { id: 'fuga', n: 'Gotea algo debajo', k: 'mancha aceite agua liquido piso charco fuga gotea olor', r: 2, tip: 'Pon un cartón debajo: marrón o negro es aceite; verde, rosado o naranja es refrigerante; claro y resbaloso puede ser freno.', c: [
    ['carter', 24, 'Tapón o junta: aceite al centro adelante.', 'Limpia y observa.'], ['m_carter', 28, 'Tapón, junta o retén.', 'Limpia y observa.'], ['tapa_valvulas', 18, 'Aceite que baja desde arriba.', 'Mira los costados del motor.'], ['mangueras', 16, 'Refrigerante bajo el frente.', 'Costra en abrazaderas.'], ['radiador', 14, 'Refrigerante en el frente.', 'Presuriza en frío.'], ['filtro_aceite', 12, 'Sello mal asentado.', 'Suele ocurrir tras un cambio.'], ['bomba_agua', 11, 'Goteo del lado de la correa.', 'Orificio testigo.'], ['m_grifo', 14, 'Olor a gasolina: urgente.', 'Cierra el grifo y no enciendas.'], ['carburador', 12, 'Rebalse por aguja sucia.', 'Cierra el grifo.'], ['lineas_freno', 9, 'Líquido claro junto a una rueda: no conduzcas.', 'Revisa el nivel.'], ['caja', 9, 'Retenes de la caja.', 'Aceite más espeso.'], ['lineas_comb', 8, 'Olor a combustible: no enciendas el motor.', 'Revisa a simple vista.'], ['m_horquilla', 9, 'Aceite en las barras.', 'Pasa un trapo.'], ['amort_del', 5, 'Aceite en el amortiguador.', 'Cuerpo húmedo.']] },
  { id: 'explota', n: 'Explosiones o tironeo', k: 'jalonea falla cascabelea contraexplosion tirones corta', r: 1, tip: 'Un tirón seco suele ser chispa; uno progresivo, combustible.', c: [
    ['bujias', 28, 'Chispa intermitente.', 'Revisa y calibra.'], ['bobinas', 20, 'Falla bajo carga o humedad.', 'Intercambia y compara.'], ['m_escape', 18, 'Entra aire por la junta.', 'Hollín en la culata.'], ['carburador', 18, 'Mezcla pobre.', 'Mejora con el cebador.'], ['filtro_comb', 14, 'Flujo restringido.', 'Mide la presión.'], ['m_cdi', 11, 'Corta la chispa en caliente.', 'Prueba con otro.'], ['m_valvulas', 12, 'Válvula que no cierra.', 'Calibra.'], ['inyectores', 11, 'Inyector sucio.', 'Limpieza.'], ['bomba_comb', 10, 'Presión inestable.', 'Manómetro.'], ['cableado', 6, 'Falso contacto.', 'Mueve el arnés.']] },
  { id: 'direccion-dura', n: 'Dirección dura o con juego', k: 'timon volante manubrio pesado flojo gira', r: 3, only: ['auto', 'moto', 'taxi'], tip: 'Un juego que aparece de golpe es motivo para no circular.', c: [
    ['neumaticos', 26, 'La presión baja endurece la dirección.', 'Mide en frío.'], ['cremallera', 26, 'Asistencia o desgaste.', 'Mide el juego en el timón.'], ['terminales', 20, 'Juego en las puntas.', 'Prueba a las 3 y 9.'], ['m_rodajes_dir', 38, 'Rodajes picados o muy ajustados.', 'Gira en el aire: sin punto duro.'], ['brazos', 11, 'Rótulas secas.', 'Escucha al girar.'], ['timon', 8, 'Cruceta de columna trabada.', 'Clic al girar.'], ['m_manubrio', 9, 'Cables que rozan o tubo torcido.', 'Gira de tope a tope.'], ['correa_acc', 6, 'Si la dirección es hidráulica, la correa la mueve.', 'Inspección.']] },
  { id: 'luces', n: 'Fallan las luces', k: 'faro foco direccional parpadea oscuro quemado electrico', r: 2, tip: 'Un solo lado: foco. Todo a la vez: fusible, masa o interruptor.', c: [
    ['faros', 28, 'Foco quemado o conector.', 'Mide 12 V.'], ['focos_post', 26, 'Foco o contacto oxidado.', 'Intercambia.'], ['fusiblera', 20, 'Fusible o relé.', 'Mide continuidad.'], ['m_regulador', 18, 'Sobrevoltaje quema focos.', 'Más de 15 V confirma.'], ['cableado', 14, 'Masa mala.', 'Prueba con cable a masa.'], ['bateria', 8, 'Voltaje bajo.', 'Mide en reposo.'], ['m_encendido', 7, 'Contacto intermitente.', 'Mueve la llave.']] },
];

// Flujos por tipo de vehículo: cadenas de piezas por donde circula cada cosa.
export const FLOWS = {
  comb: { n: 'Combustible', color: 0xf39ac4, paths: { auto: [['tanque', 'bomba_comb', 'filtro_comb', 'lineas_comb', 'bomba_alta', 'inyectores', 'pistones']], moto: [['m_tanque', 'm_grifo', 'lineas_comb', 'carburador', 'm_culata'], ['bomba_comb', 'lineas_comb', 'inyectores', 'm_culata']] } },
  aire: { n: 'Aire y escape', color: 0xd8dee4, paths: { auto: [['filtro_aire', 'turbo', 'intercooler', 'cuerpo_acel', 'admision', 'culata', 'multiple_escape', 'catalizador', 'silenciador']], moto: [['filtro_aire', 'carburador', 'cuerpo_acel', 'm_culata', 'm_piston', 'm_escape']] } },
  elec: { n: 'Electricidad', color: 0xffe066, paths: { auto: [['bateria', 'fusiblera', 'ecu', 'bobinas', 'bujias'], ['alternador', 'bateria', 'arrancador'], ['fusiblera', 'faros'], ['fusiblera', 'focos_post'], ['ecu', 'inyectores']], moto: [['m_estator', 'm_regulador', 'bateria', 'm_encendido', 'm_cdi', 'bobinas', 'bujias'], ['bateria', 'ecu', 'bobinas'], ['bateria', 'arrancador'], ['bateria', 'faros'], ['bateria', 'focos_post']] } },
  agua: { n: 'Refrigerante', color: 0x58c4ff, paths: { auto: [['bomba_agua', 'block', 'culata', 'termostato', 'mangueras', 'radiador', 'bomba_agua'], ['radiador', 'deposito']], moto: [['bomba_agua', 'm_cilindro', 'm_culata', 'mangueras', 'radiador', 'bomba_agua']] } },
  freno: { n: 'Frenos', color: 0xff6b5e, paths: { auto: [['bomba_freno', 'abs', 'calipers', 'pastillas', 'discos_del'], ['abs', 'lineas_freno', 'freno_post'], ['freno_mano', 'freno_post']], moto: [['bomba_freno', 'lineas_freno', 'calipers', 'pastillas', 'discos_del'], ['zapatas', 'freno_post']] } },
  fuerza: { n: 'Fuerza a las ruedas', color: 0xb9a2f2, paths: { auto: [['pistones', 'ciguenal', 'embrague', 'caja', 'palieres', 'neumaticos'], ['caja', 'transfer', 'cardan', 'diferencial']], moto: [['m_piston', 'm_ciguenal', 'embrague', 'caja', 'm_kit', 't_eje', 'neumaticos']] } },
};
// Conexiones extra: si falla A, puede dañar o afectar a B.
export const LINKS = [
  ['correa_acc', 'alternador'], ['correa_acc', 'bomba_agua'], ['correa_acc', 'compresor_ac'], ['distribucion', 'valvulas'], ['distribucion', 'pistones'], ['bomba_agua', 'culata'], ['radiador', 'culata'], ['termostato', 'culata'], ['ventilador', 'radiador'],
  ['carter', 'ciguenal'], ['carter', 'turbo'], ['carter', 'valvulas'], ['filtro_aceite', 'ciguenal'], ['filtro_aceite', 'turbo'], ['filtro_aire', 'pistones'], ['bujias', 'catalizador'], ['bobinas', 'catalizador'], ['inyectores', 'catalizador'], ['sensor_o2', 'inyectores'],
  ['pastillas', 'discos_del'], ['calipers', 'pastillas'], ['calipers', 'discos_del'], ['amort_del', 'neumaticos'], ['amort_post', 'neumaticos'], ['terminales', 'neumaticos'], ['brazos', 'neumaticos'], ['cremallera', 'terminales'], ['timon', 'cremallera'], ['barra_estab', 'brazos'], ['rodajes', 'discos_del'], ['rodajes', 'neumaticos'],
  ['soportes_motor', 'palieres'], ['soportes_motor', 'silenciador'], ['zapatas', 'freno_post'], ['alternador', 'bateria'], ['bateria', 'arrancador'], ['cableado', 'ecu'], ['cableado', 'faros'], ['muelles', 'cardan'],
  ['m_carter', 'm_ciguenal'], ['m_carter', 'm_valvulas'], ['m_carter', 'embrague'], ['m_carter', 'caja'], ['filtro_aire', 'm_piston'], ['filtro_aire', 'carburador'], ['m_cadenilla', 'm_valvulas'], ['m_valvulas', 'm_culata'], ['m_piston', 'm_cilindro'], ['m_regulador', 'bateria'], ['m_regulador', 'faros'], ['m_estator', 'm_regulador'], ['m_cables', 'embrague'], ['m_kit', 'rodajes'], ['m_kit', 'caja'], ['m_rodajes_dir', 'neumaticos'], ['m_horquilla', 'neumaticos'], ['m_amort', 'neumaticos'], ['m_basculante', 'm_kit'], ['t_eje', 'neumaticos'], ['m_kit', 't_eje'], ['muelles', 't_eje'], ['t_cabina', 't_banca'], ['t_cabina', 't_toldo'],
];
