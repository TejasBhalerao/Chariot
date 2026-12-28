// Marathi narration script for the guided tour (Play button, bottom centre).
// FIRST DRAFT: needs a native Marathi reader to check wording, meaning and pronunciation before audio is recorded.
// Mirrors js/tour-script.js: same keys, same order, one line per lesson. Sanskrit names stay as they are.
// Voice: a warm, calm, female narrator. Speak slowly, with short pauses between sentences.
// Used by the guided tour when the language is Marathi. Narration files: audio/tour-mr/<key>.mp3.

export const TOUR_MR = [
  {
    key: 'atman',
    line: 'चला, कल्पना करूया की तुम्ही रथावर उभे असलेले स्वार आहात, आणि हा रथ तुमच्या संपूर्ण आयुष्यातून पुढे जात आहे. तुम्ही रथ नाही. तुमचे खरे स्वरूप, आत्मा, आतून हे सर्व पाहत असतो.',
  },
  {
    key: 'buddhi',
    line: 'दिशा कोण ठरवतो? सारथी, म्हणजे बुद्धी, तुमची विवेकबुद्धी. ती समोरचा रस्ता पाहते आणि कोणता मार्ग घ्यायचा ते ठरवते. बुद्धीला सारथी म्हणून ओळखा, म्हणजे प्रवासाला एक उद्देश मिळतो.',
  },
  {
    key: 'manas',
    line: 'सारथी आणि घोड्यांच्या मध्ये असतात लगाम: मन, म्हणजे तुमचे मन. ते घट्ट धरले, तर मार्गदर्शन होते. सैल सोडले, तर घोडे सैरावैरा धावतात, तसेच अस्वस्थ मन येणाऱ्या प्रत्येक विचारामागे धावते.',
  },
  {
    key: 'indriyas',
    line: 'घोडे म्हणजे इंद्रिये, तुमची पाच इंद्रिये: दृष्टी, श्रवण, स्पर्श, चव आणि गंध. ती बलवान आहेत आणि जिवंतपणाने भरलेली आहेत. कुशल सारथी त्यांच्याशी लढत नाही. तो त्यांना मार्गदर्शन करतो.',
  },
  {
    key: 'sharira',
    line: 'रथ म्हणजे तुमचे शरीर, शरीर. हे मौल्यवान प्रवाशाला प्रत्येक ऋतूतून वाहून नेते. त्याला अन्न, विश्रांती आणि काळजी लागते. चांगली दुरुस्ती असलेला रथ लांबवर जातो, आणि चांगली काळजी घेतलेले शरीरही तसेच जाते.',
  },
  {
    key: 'vishaya',
    line: 'पुढे रस्ता आहे: विषय, म्हणजे आपण पाहतो, ऐकतो आणि स्पर्श करतो ते जग. प्रत्येक प्रवास जमिनीवर चाकाच्या खुणा उमटवतो, आणि त्या खुणा सवयी बनतात. तुम्ही कोणत्या खुणा कोरत आहात, ते पहा.',
  },
  {
    key: 'samsara',
    line: 'रस्ता एका मोठ्या वळणात जातो, ज्याला संसार म्हणतात: जन्म, जीवन, मृत्यू आणि पुनर्जन्म. विवेकाशिवाय तीच ओढ आणि तेच नुकसान पुन्हा पुन्हा येते. स्वाराला समजेपर्यंत चाक फिरत राहते.',
  },
  {
    key: 'moksha',
    line: 'रस्त्याच्या शेवटी मोक्ष, म्हणजे मुक्ती, वाट पाहत आहे. बुद्धी दिशा ठरवते, मन लगाम धरते आणि इंद्रिये सेवा करतात. मग प्रवाशाला भीती आणि इच्छा फरफटत नेत नाहीत. हेच परम स्थान आहे.',
  },
  {
    key: 'brahman',
    line: 'शेवटी, वर पहा. ब्रह्म हे एकच सत्य आहे, जे रथात, घोड्यांत, रस्त्यात आणि प्रवाशात सर्वत्र आहे. तत् त्वम् असि: ते तूच आहेस. आत्म्याच्या रथातून हा प्रवास केल्याबद्दल धन्यवाद.',
  },
];

// Closing line, played after the Brahman part ends (audio/tour-mr/closing.mp3). No lesson card.
export const TOUR_MR_CLOSING = {
  key: 'closing',
  line: 'जर हा प्रवास तुमच्याशी बोलला असेल, तर त्याला लाइक करा, त्यावर एक विचार लिहा, आणि ज्याला यातून काही शिकता येईल अशा कुणाशी तरी तो शेअर करा.',
};

// Where each part starts in audio/tour-mr/tour-mr-full.mp3, in seconds, in the same order as TOUR_MR.
// Each part is one ElevenLabs clip, with a 0.9 s pause between clips (as the English tour does).
export const TOUR_MR_STARTS = [0, 15.267, 31.815, 49.146, 66.973, 85.819, 102.915, 120.246, 137.734];
