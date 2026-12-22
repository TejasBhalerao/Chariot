// Lesson content for Ratha Kalpana.
// Teachings are interpretive paraphrases of the Katha Upanishad (1.3.3–1.3.7, 2.1.x),
// the Bhagavad Gita and the Isha, Brihadaranyaka and Chandogya Upanishads.
// Each lesson maps one part of the chariot to the human (within you) and the world.

export const LESSONS = [
  {
    key: 'atman',
    sanskrit: 'आत्मन्',
    name: 'Atman',
    english: 'The Self, the rider',
    role: 'You, standing on the chariot. The witness, not the vehicle.',
    teaching:
      'The rider is not the chariot. The Atman is the awareness that uses the body, senses and mind, yet is not reducible to any of them. You can watch a thought arise without becoming it. That watching is close to the rider.',
    self: 'The quiet observer behind your thoughts, feelings and sensations: the part of you that notices.',
    world: 'The conscious presence through which any world appears to anyone at all.',
    quote: {
      text: 'It is not born, nor does it die… It is not slain when the body is slain.',
      source: 'Bhagavad Gita 2.20 (paraphrase)',
    },
    reflect: 'Can you notice a single thought, without becoming it, for one full breath?',
  },
  {
    key: 'sharira',
    sanskrit: 'शरीर',
    name: 'Sharira',
    english: 'The body, the chariot',
    role: 'The vehicle that carries the Self across the road of life.',
    teaching:
      'The body is the chariot: built with care, needing maintenance, and carrying something far more important than itself. Treating it well is not vanity; it is respect for the vehicle that makes the journey possible.',
    self: 'Breath, sleep, food, posture, and the body’s signals of stress and rest.',
    world: 'The structures, tools and vehicles humans build to carry their lives, and the ecology that sustains them.',
    quote: {
      text: 'Know the body as the chariot.',
      source: 'Katha Upanishad 1.3.3',
    },
    reflect: 'How does your vehicle feel today, and what is it asking for?',
  },
  {
    key: 'buddhi',
    sanskrit: 'बुद्धि',
    name: 'Buddhi',
    english: 'The intellect, the charioteer',
    role: 'Discernment: the one who decides the direction.',
    teaching:
      'The charioteer sees the road ahead and chooses where the horses go. Buddhi is discernment: telling what is real and useful from what merely attracts. Krishna steers calmly because the intellect is anchored, not because it is passive.',
    self: 'Your capacity to judge, weigh evidence, and choose a course on purpose.',
    world: 'Reason, science and ethics; institutions judged by whether they are wise, not just powerful.',
    quote: {
      text: 'Know the intellect as the charioteer, and the mind as the reins.',
      source: 'Katha Upanishad 1.3.3',
    },
    reflect: 'When you decide something, what is steering: a craving, or clear judgment?',
  },
  {
    key: 'manas',
    sanskrit: 'मनस्',
    name: 'Manas',
    english: 'The mind, the reins',
    role: 'The link between the senses and the intellect.',
    teaching:
      'The reins connect the charioteer to the horses. Held firm, they give direction; slack, the horses run wild. The mind is restless, but it can be trained through steady practice and detachment.',
    self: 'Attention, memory, imagination and emotion: the faculty that receives and sorts experience.',
    world: 'Shared attention: what a society notices, repeats and believes, and what its media keeps pulling it toward.',
    quote: {
      text: 'Without doubt the mind is restless and hard to hold, but it is governed by practice and by letting go.',
      source: 'Bhagavad Gita 6.35 (paraphrase)',
    },
    reflect: 'What has held your attention most this week, and did you choose it?',
  },
  {
    key: 'indriyas',
    sanskrit: 'इन्द्रिय',
    name: 'Indriyas',
    english: 'The senses, the horses',
    role: 'Powerful energy that carries you forward, and needs direction.',
    teaching:
      'The horses are strong and life-giving: sight, sound, touch, taste and smell. Left alone they pull in every direction. The Gita compares a mind that follows the roving senses to a wind carrying a boat off course.',
    self: 'Appetite, sensation and impulse: the pull toward pleasure and away from discomfort.',
    world: 'Economies that monetise attention and appetite, and the sensory noise of modern life.',
    quote: {
      text: 'When the mind follows the roving senses, it carries away one’s wisdom, as the wind carries a boat on water.',
      source: 'Bhagavad Gita 2.67 (paraphrase)',
    },
    reflect: 'Which horse is pulling hardest right now, and where does it want to go?',
  },
  {
    key: 'vishaya',
    sanskrit: 'विषय',
    name: 'Vishaya',
    english: 'Objects of the senses, the road',
    role: 'The terrain of experience: people, things, places, events.',
    teaching:
      'The road is the field the senses travel. It is not evil; it is where life happens. Its wheel ruts show how repetition carves habits into the ground, so the road shapes the traveller as much as the traveller shapes the road.',
    self: 'Experiences, places and relationships that have worn grooves into your habits.',
    world: 'Nature, cities, culture and history: the shared terrain on which every life unfolds.',
    quote: {
      text: 'The objects of the senses are the roads on which the horses travel.',
      source: 'Katha Upanishad 1.3.4 (paraphrase)',
    },
    reflect: 'Which ruts has your road carved into you, and which would you choose to deepen?',
  },
  {
    key: 'moksha',
    sanskrit: 'मोक्ष',
    name: 'Moksha',
    english: 'Liberation, the destination',
    role: 'The end of the path: freedom from being dragged by the horses.',
    teaching:
      'The destination is not a far-off place. It is the state in which intellect steers, mind holds the reins and senses serve, so that one is no longer born again into the same compulsions. The Upanishad names it the supreme abode.',
    self: 'Inner freedom and steadiness: acting from clarity rather than from pull or fear.',
    world: 'A world in which wisdom leads and suffering from avoidable compulsion is reduced.',
    quote: {
      text: 'He who has discrimination as the charioteer and the mind as the reins reaches the end of the path, the supreme abode.',
      source: 'Katha Upanishad 1.3.7 (paraphrase)',
    },
    reflect: 'What would one free, unhurried hour look like on an ordinary Tuesday?',
  },
  {
    key: 'samsara',
    sanskrit: 'संसार',
    name: 'Samsara',
    english: 'The journey of birth and rebirth',
    role: 'The wheel: the same landmarks return until the rider learns.',
    teaching:
      'The road loops. Without discernment, the same patterns return: the same cravings, the same losses, the same beginnings. The Upanishad says the one who lacks discrimination keeps wandering through samsara. The Gita likens bodily change to discarding old clothes.',
    self: 'Repeating patterns in habits, moods and relationships that come back until understood.',
    world: 'History’s cycles: wars, booms, and mistakes that recur until a people learns from them.',
    quote: {
      text: 'As a person casts off worn-out garments and puts on new ones, so the embodied self casts off worn bodies and enters new ones.',
      source: 'Bhagavad Gita 2.22 (paraphrase)',
    },
    reflect: 'Which loop have you run more than once, and what would break it?',
  },
  {
    key: 'brahman',
    sanskrit: 'ब्रह्मन्',
    name: 'Brahman',
    english: 'The ultimate reality that pervades all',
    role: 'Not one more object on the road: the reality in which every object appears.',
    teaching:
      'Brahman is the one consciousness that pervades the chariot, the horses, the road and the sun alike. The Isha Upanishad begins: all this is to be clothed by the Lord. Press “Reveal Brahman” and every part of the scene glows with the same light.',
    self: 'The awareness shared by all experience, the common ground beneath “me” and “you”.',
    world: 'The one reality that underlies the many: the unity that makes compassion and understanding possible.',
    quote: {
      text: 'Tat tvam asi: That thou art.',
      source: 'Chandogya Upanishad 6.8.7',
    },
    reflect: 'Where do you notice the same awareness in yourself and in another person?',
  },
];

export const LESSON_INDEX = Object.fromEntries(LESSONS.map((l, i) => [l.key, i]));
