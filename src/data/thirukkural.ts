export interface ThirukkuralData {
  number: number;
  chapterNumber: number;
  chapterName: string;
  chapterNameTamil: string;
  tamil: string;
  transliteration: string;
  translation: string;
  significance: string;
}

export const VERIFIED_THIRUKKURALS: ThirukkuralData[] = [
  {
    number: 1,
    chapterNumber: 1,
    chapterName: 'The Primordial Spirit',
    chapterNameTamil: 'கடவுள் வாழ்த்து',
    tamil: 'அகர முதல எழுத்தெல்லாம் ஆதி\nபகவன் முதற்றே உலகு.',
    transliteration: 'Akara mudhala ezhuththellaam aadhi bagavan mudhatre ulagu.',
    translation: 'As the letter "A" is the first of all letters, so the Primordial Spirit is first in all the world.',
    significance: 'Statue of Origin & Virtue',
  },
  {
    number: 391,
    chapterNumber: 40,
    chapterName: 'Flawless Learning & Conduct',
    chapterNameTamil: 'கல்வி',
    tamil: 'கற்க கசடறக் கற்பவை கற்றபின்\nநிற்க அதற்குத் தக.',
    transliteration: 'Karka kasadarak karpavai katrapin nirka adharkuth thaga.',
    translation: 'Learn thoroughly whatever is worth learning; and having learned, live steadfastly in alignment with that truth.',
    significance: 'Statue of Wisdom & Action',
  },
  {
    number: 392,
    chapterNumber: 40,
    chapterName: 'Insight & Discernment',
    chapterNameTamil: 'கல்வி',
    tamil: 'எண்ணென்ப ஏனை எழுத்தென்ப இவ்விரண்டும்\nகண்ணென்ப வாழும் உயிர்க்கு.',
    transliteration: 'Ennenba enai ezhuththenba ivvirandum kannenba vaazhum uyirkku.',
    translation: 'Numbers and letters, science and words—these two are hailed as the eyes of living beings.',
    significance: 'Statue of Discernment & Cosmic Purpose',
  },
];
