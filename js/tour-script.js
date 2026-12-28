// Narration script for the guided tour (Play button, bottom centre).
// Voice: a warm, calm, female narrator. Speak slowly, with short pauses between sentences.
// Each line is read in the lesson card while its lesson is open. When ElevenLabs audio exists at
// audio/tour/<key>.mp3, the tour plays that file and moves on when it ends.

export const TOUR = [
  {
    key: 'atman',
    line: "Let’s imagine you are the rider, standing on a chariot that moves through the whole of your life. You are not the chariot. Your true self, the Atman, watches everything from within.",
  },
  {
    key: 'buddhi',
    line: 'Who holds the direction? The driver, the Buddhi, your intellect. It sees the road ahead and judges which path is worth taking. Know the intellect as the charioteer, and the journey has a purpose.',
  },
  {
    key: 'manas',
    line: 'Between the driver and the horses are the reins: the Manas, your mind. Held firm, they guide. Left slack, the horses bolt in every direction, just as a restless mind chases every passing thought.',
  },
  {
    key: 'indriyas',
    line: 'The horses are the Indriyas, your five senses: sight, sound, touch, taste and smell. They are strong and full of life. A skilled driver does not fight them. The driver guides them.',
  },
  {
    key: 'sharira',
    line: 'The chariot is your body, the Sharira. It carries the precious passenger through every season. It needs food, rest and care. A chariot kept in good repair travels far, and so does a body looked after well.',
  },
  {
    key: 'vishaya',
    line: 'Ahead lies the road: the Vishaya, the world of things we see, hear and touch. Every journey wears ruts into the ground, and those ruts become habits. Notice which ones you are carving.',
  },
  {
    key: 'samsara',
    line: 'The road curves into a great loop called Samsara: birth, life, death and rebirth. Without discernment, the same cravings and losses return again and again. The wheel turns until the rider understands.',
  },
  {
    key: 'moksha',
    line: 'At the end of the road waits Moksha, liberation. The intellect steers, the mind holds the reins, and the senses serve. The traveller is no longer dragged by fear and desire. This is the supreme place.',
  },
  {
    key: 'brahman',
    line: 'Finally, look up. Brahm is the one reality that pervades the chariot, the horses, the road and the traveller. Tat tvam asi: That thou art. Thank you for taking this journey through the Chariot of the Self.',
  },
];

// Closing line, played after the Brahman part ends (audio/tour/closing.mp3). No lesson card.
export const TOUR_CLOSING = {
  key: 'closing',
  line: 'If this journey spoke to you, like it, add a reflection, and share it with someone who can learn from it too.',
};
