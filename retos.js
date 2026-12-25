// Bromas: favores a Ylay a cambio de revivir o de más ayudas. [petición, botón, cómo queda en la lista de deudas]
const FAVORS = [
  ['Ve a darle un beso a Ylay. Pero un beso bien dao, ¿eh?', 'Beso dao', 'Un beso'],
  ['Dale a Ylay un abrazo de diez segundos. Sin soltar antes, que te veo.', 'Abrazo dao', 'Un abrazo de diez segundos'],
  ['Dile a Ylay «te quiero, miarma» en voz alta y sin reírte.', 'Dicho queda', 'Un «te quiero, miarma»'],
  ['Pregúntale a Ylay si ha comío bien hoy.', 'Preguntao', 'Preguntar si ha comío'],
  ['Prepárale a Ylay un cafelito o algo rico.', 'Preparao', 'Un cafelito'],
  ['Cuéntale a Ylay un chiste malo. Cuanto más malaje, mejor.', 'Contao', 'Un chiste malo'],
  ['Échate un bailecito de diez segundos delante de Ylay. Con arte.', 'Bailao', 'Un bailecito'],
  ['Di en voz alta que este es el mejor juego del mundo entero.', 'Lo digo y lo firmo', 'Decir que este juego es el mejor'],
  ['Mándale a Ylay un audio cantando una copla.', 'Mandao', 'Un audio cantando una copla'],
  ['Dale a Ylay un beso en la frente.', 'Beso dao', 'Un beso en la frente'],
  ['Llama a Ylay na más que pa saber cómo está.', 'Ya he llamao', 'Una llamaíta'],
  ['Promete croquetas a Ylay pa esta semana. De las buenas.', 'Prometío', 'Unas croquetas'],
  ['Hazte una foto con Ylay poniendo caras raras.', 'Foto hecha', 'Una foto con caras raras'],
  ['Choca los cinco con Ylay y di «¡ole!».', 'Chocaos', 'Chocar los cinco'],
  ['Hazle a Ylay un gazpachito fresquito.', 'Hecho', 'Un gazpachito'],
  ['Píllale a Ylay unos churros con chocolate.', 'Pillaos', 'Unos churros'],
];
const VERDICTS = ['Ylay dice que vale.', 'Aprobao por el tribunal de los besos.', 'Se acepta. Y con nota.', 'Venga, vale, pero se te ha escapao la risa.', 'El gato lo ha visto to. Correcto.', '¡Ole ahí! Colaaa.'];
const CHEERS = ['Ylay te manda un beso, miarma.', 'Ylay te aplaude desde aquí: ¡ole, ole y ole!', 'Ylay ya sabía que podías. No ni na.', 'Esto se celebra con un abrazo a Ylay.', 'Ylay presume de ti por to el barrio.', 'Qué arte más grande, por Dió.', 'Eres un bastinazo, que lo sepas.', 'Tela marinera cómo juegas.'];
const MEOWS = ['Miau, miarma.', 'Prrrr… qué gustito.', 'Ylay te quiere una jartá.', '¿Le has dao hoy un beso a Ylay?', 'Yo he ayudao a Ylay con las fichas. Un poquito.', 'Una partidita más y a dormir. O dos.', 'Ofú, qué caló hace aquí.', 'Estoy guarnío de no hacer na.', 'Illo, ¿hay pescaíto?', '¿Eso que huele es un puchero?', 'Aquí se está de categoría.'];
// Gritos por racha de parejas seguidas, cada vez más grandes
const OLES = { 4: ['¡Ole!', '¡Arsa!', '¡Ea!'], 8: ['¡Qué arte!', '¡Ole tú!', '¡Qué perita!'], 13: ['¡Bastinazo!', '¡Vaya pechá!', '¡No ni na!'], 20: ['¡Imparable!', '¡Ozú, qué fiera!'] };
const NOPE = {
  tapada: ['Ofú, esa tiene otra encima.', 'Quieto parao, que está tapá.', 'Esa no, miarma: tiene otra encima.'],
  encajada: ['Esa está encajá por los dos laos.', 'No sale: tiene vecinas a los dos laos.'],
};
