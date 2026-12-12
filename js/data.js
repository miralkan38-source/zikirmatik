/**
 * SEKÎNE — Doğrulanmış Veri Seti
 * Ayet Mealleri: Diyanet İşleri Başkanlığı Kur'an-ı Kerim Portalı (kuran.diyanet.gov.tr)
 * Hadis-i Şerifler: Diyanet İşleri Başkanlığı Hadislerle İslam & Riyazü's-Salihin
 */
window.SekineData = (function () {
  'use strict';

  const FARD_PRAYERS = [
    { id: 'sabah', name: 'Sabah', desc: '2 Rekât Sünnet • 2 Rekât Farz', badge: 'Farz', icon: 'dawn' },
    { id: 'ogle', name: 'Öğle', desc: '4 Sünnet • 4 Farz • 2 Son Sünnet', badge: 'Farz', icon: 'sun' },
    { id: 'ikindi', name: 'İkindi', desc: '4 Rekât Sünnet • 4 Rekât Farz', badge: 'Farz', icon: 'afternoon' },
    { id: 'aksam', name: 'Akşam', desc: '3 Rekât Farz • 2 Rekât Sünnet', badge: 'Farz', icon: 'sunset' },
    { id: 'yatsi', name: 'Yatsı', desc: '4 Sünnet • 4 Farz • 2 Son Sünnet', badge: 'Farz', icon: 'night' },
    { id: 'vitir', name: 'Vitir', desc: '3 Rekât Vacip Namaz', badge: 'Vacip', icon: 'star' }
  ];

  const DEFAULT_NAFILES = [
    { id: 'teheccud', name: 'Teheccüd Namazı', desc: 'Gece uyanılarak kılınan faziletli namaz', isDefault: true },
    { id: 'israk', name: 'İşrak Namazı', desc: 'Güneş doğduktan ~45 dakika sonra 2 rekât', isDefault: true },
    { id: 'duha', name: 'Duhâ (Kuşluk) Namazı', desc: 'Kuşluk vakti kılınan 2–8 rekât namaz', isDefault: true },
    { id: 'evvabin', name: 'Evvâbîn Namazı', desc: 'Akşam namazından sonra 2–6 rekât', isDefault: true },
    { id: 'tesbih', name: 'Tesbih Namazı', desc: '4 rekât nafile tesbih namazı', isDefault: true }
  ];

  const DEFAULT_DHIKRS = [
    {
      id: 'subhanallah',
      name: 'Sübhanallah',
      arabic: 'سُبْحَانَ اللَّهِ',
      reading: 'Allah’ı her türlü noksanlıktan tenzih ederim.',
      target: 33,
      isDefault: true
    },
    {
      id: 'elhamdulillah',
      name: 'Elhamdülillah',
      arabic: 'اَلْحَمْدُ لِلَّهِ',
      reading: 'Hamd yalnızca Allah’a mahsustur.',
      target: 33,
      isDefault: true
    },
    {
      id: 'allahuekber',
      name: 'Allahu Ekber',
      arabic: 'اَللَّهُ أَكْبَرُ',
      reading: 'Allah en büyüktür.',
      target: 33,
      isDefault: true
    },
    {
      id: 'tevhid',
      name: 'Kelime-i Tevhid',
      arabic: 'لَا إِلٰهَ إِلَّا اللَّهُ',
      reading: 'Lâ ilâhe illallâh — Allah’tan başka ilâh yoktur.',
      target: 100,
      isDefault: true
    },
    {
      id: 'salavat',
      name: 'Salavat-ı Şerife',
      arabic: 'اَللّٰهُمَّ صَلِّ عَلٰى سَيِّدِنَا مُحَمَّدٍ',
      reading: 'Allâhümme salli alâ seyyidinâ Muhammed.',
      target: 100,
      isDefault: true
    },
    {
      id: 'istigfar',
      name: 'Estağfirullah',
      arabic: 'أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ',
      reading: 'Estağfirullâhe’l-azîm — Yüce Allah’tan bağışlanma dilerim.',
      target: 100,
      isDefault: true
    },
    {
      id: 'subhanallah_bihamdihi',
      name: 'Sübhanallahi ve bihamdihi',
      arabic: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
      reading: 'Allah’ı hamdiyle tesbih ve tenzih ederim.',
      target: 100,
      isDefault: true
    },
    {
      id: 'havkale',
      name: 'Lâ havle velâ kuvvete',
      arabic: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ',
      reading: 'Güç ve kuvvet yalnızca Allah’tandır.',
      target: 99,
      isDefault: true
    },
    {
      id: 'hasbunallah',
      name: 'Hasbünallah',
      arabic: 'حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ',
      reading: 'Allah bize yeter, O ne güzel vekildir.',
      target: 33,
      isDefault: true
    }
  ];

  /**
   * 31 Günlük Doğrulanmış Ayet Meali ve Hadis-i Şerif Veri Seti
   * Her gün yılın gününe göre döngüsel olarak seçilir.
   */
  const DAILY_WISDOM = [
    {
      day: 1,
      theme: 'Zikir ve Huzur',
      ayah: {
        text: 'Onlar, inananlar ve kalpleri Allah’ı anmakla huzura kavuşanlardır. Biliniz ki, kalpler ancak Allah’ı anmakla huzur bulur.',
        ref: 'Ra‘d Suresi, 13/28'
      },
      hadith: {
        text: 'Rabbini zikreden kimse ile zikretmeyen kimsenin misali, diri ile ölünün misali gibidir.',
        ref: 'Buhârî, Deavât, 66; Müslim, Müsâfirîn, 211',
        book: 'Diyanet İşleri Başkanlığı • Hadislerle İslam, C. 2, Zikir Bölümü'
      }
    },
    {
      day: 2,
      theme: 'Zikir ve Şükür',
      ayah: {
        text: 'Artık siz beni anın ki ben de sizi anayım. Bana şükredin, bana nankörlük etmeyin!',
        ref: 'Bakara Suresi, 2/152'
      },
      hadith: {
        text: 'Dilde hafif, mizanda ağır iki kelime vardır. Onlar Rahmân katında da çok sevilendir: “Sübhânallâhi ve bi-hamdihî, sübhânallâhi’l-azîm.”',
        ref: 'Buhârî, Deavât, 65; Müslim, Zikir, 31',
        book: 'Diyanet İşleri Başkanlığı • Hadislerle İslam & Riyazü’s-Salihin'
      }
    },
    {
      day: 3,
      theme: 'Sabır ve Namaz',
      ayah: {
        text: 'Ey iman edenler! Sabrederek ve namaz kılarak Allah’tan yardım dileyin. Şüphe yok ki, Allah sabredenlerle beraberdir.',
        ref: 'Bakara Suresi, 2/153'
      },
      hadith: {
        text: 'Birinizin kapısının önünde bir nehir olsa, o kimse her gün bu nehirde beş defa yıkansa, kirinden bir şey kalır mı? Beş vakit namaz işte bunun gibidir. Allah beş vakit namazla günahları silip yok eder.',
        ref: 'Buhârî, Mevâkît, 6; Müslim, Mesâcid, 283',
        book: 'Diyanet İşleri Başkanlığı • Hadislerle İslam, C. 2, Namaz Bölümü'
      }
    },
    {
      day: 4,
      theme: 'Samimiyet ve Niyet',
      ayah: {
        text: 'Allah hiçbir kimseyi, gücünün yetmediği bir şeyle yükümlü kılmaz; lehinde olanı da kendi kazandığıdır, aleyhinde olanı da kendi kazandığıdır.',
        ref: 'Bakara Suresi, 2/286'
      },
      hadith: {
        text: 'Ameller niyete göredir. Herkes sadece niyetinin karşılığını alır.',
        ref: 'Buhârî, Bed’ü’l-vahy, 1; Müslim, İmâre, 155',
        book: 'Diyanet İşleri Başkanlığı • Hadislerle İslam, C. 3, Niyet ve Davranış'
      }
    },
    {
      day: 5,
      theme: 'Kolaylık ve Ümit',
      ayah: {
        text: 'Şüphesiz güçlükle beraber bir kolaylık vardır. Gerçekten, zorlukla beraber bir kolaylık daha vardır.',
        ref: 'İnşirâh Suresi, 94/5-6'
      },
      hadith: {
        text: 'Kolaylaştırın, zorlaştırmayın; müjdeleyin, nefret ettirmeyin!',
        ref: 'Buhârî, İlim, 11; Müslim, Cihâd, 6-7',
        book: 'Diyanet İşleri Başkanlığı • Hadislerle İslam, C. 6'
      }
    },
    {
      day: 6,
      theme: 'Dua ve Yakınlık',
      ayah: {
        text: 'Kullarım, beni senden sorarlarsa, (bilsinler ki), gerçekten ben (onlara çok) yakınım. Bana dua edince, dua edenin duasına cevap veririm. O hâlde, doğru yolu bulmaları için benim davetime uysunlar, bana iman etsinler.',
        ref: 'Bakara Suresi, 2/186'
      },
      hadith: {
        text: 'Kulun Rabbine en yakın olduğu an secde hâlidir. Öyleyse secdede iken çokça dua ediniz.',
        ref: 'Müslim, Salât, 215',
        book: 'Diyanet İşleri Başkanlığı • Hadislerle İslam, C. 2, Secde ve Dua'
      }
    },
    {
      day: 7,
      theme: 'Namazın Koruyuculuğu',
      ayah: {
        text: 'Kitaptan sana vahyolunanı oku, namazı da dosdoğru kıl. Çünkü namaz, insanı hayâsızlıktan ve kötülükten alıkor. Allah’ı anmak elbette en büyük ibadettir. Allah, yaptıklarınızı biliyor.',
        ref: 'Ankebût Suresi, 29/45'
      },
      hadith: {
        text: 'Temizlik imanın yarısıdır. Elhamdülillâh mizanı doldurur. Sübhânallâh ve Elhamdülillâh göklerle yer arasını doldururlar.',
        ref: 'Müslim, Tahâret, 1',
        book: 'Diyanet İşleri Başkanlığı • Hadislerle İslam, C. 1-2, Tahâret ve Zikir'
      }
    },
    {
      day: 8,
      theme: 'Şükür ve Bereket',
      ayah: {
        text: 'Hani Rabbiniz şöyle duyurmuştu: “Andolsun, eğer şükrederseniz elbette size nimetimi artırırım. Eğer nankörlük ederseniz, hiç şüphesiz azabım çok şiddetlidir.”',
        ref: 'İbrâhîm Suresi, 14/7'
      },
      hadith: {
        text: 'İnsanlara teşekkür etmeyen, Allah’a da şükretmez.',
        ref: 'Tirmizî, Birr, 35; Ebû Dâvûd, Edeb, 11',
        book: 'Diyanet İşleri Başkanlığı • Hadislerle İslam & Riyazü’s-Salihin'
      }
    },
    {
      day: 9,
      theme: 'Rahmet ve Bağışlanma',
      ayah: {
        text: 'De ki: “Ey kendilerinin aleyhine aşırı giden kullarım! Allah’ın rahmetinden ümidinizi kesmeyin. Şüphesiz Allah, bütün günahları affeder. Çünkü O, çok bağışlayandır, çok merhamet edendir.”',
        ref: 'Zümer Suresi, 39/53'
      },
      hadith: {
        text: 'Kim, günde yüz defa “Sübhânallâhi ve bi-hamdihî” derse, günahları deniz köpüğü kadar bile olsa bağışlanır.',
        ref: 'Buhârî, Deavât, 65; Müslim, Zikir, 28',
        book: 'Diyanet İşleri Başkanlığı • Hadislerle İslam, C. 2, Zikir Bölümü'
      }
    },
    {
      day: 10,
      theme: 'Tevekkül ve Teslimiyet',
      ayah: {
        text: 'Onu beklemediği yerden rızıklandırır. Kim Allah’a tevekkül ederse, O kendisine yeter. Şüphesiz Allah, emrini yerine getirendir. Allah, her şeye bir ölçü koymuştur.',
        ref: 'Talâk Suresi, 65/3'
      },
      hadith: {
        text: 'Kişi evinden çıkacağı zaman “Bismillâh, tevekkeltü alâllâh, lâ havle velâ kuvvete illâ billâh” dediğinde ona şöyle denilir: “Sana rehberlik edilir, ihtiyaçların karşılanır ve korunursun.”',
        ref: 'Ebû Dâvûd, Edeb, 102-103; Tirmizî, Deavât, 34',
        book: 'Diyanet İşleri Başkanlığı • Hadislerle İslam, C. 3, Tevekkül'
      }
    },
    {
      day: 11,
      theme: 'Çokça Zikretmek',
      ayah: {
        text: 'Ey iman edenler! Allah’ı çok çok anın. Sabah akşam O’nun yücelik ve eşsizliğini dile getirin.',
        ref: 'Ahzâb Suresi, 33/41-42'
      },
      hadith: {
        text: 'Zikrin en faziletlisi “Lâ ilâhe illallâh”tır.',
        ref: 'Tirmizî, Deavât, 9',
        book: 'Diyanet İşleri Başkanlığı • Hadislerle İslam, Zikir ve Tevhid'
      }
    },
    {
      day: 12,
      theme: 'İyilik ve Kötülüğü Giderme',
      ayah: {
        text: 'Gündüzün iki tarafında ve gecenin gündüze yakın vakitlerinde namaz kıl. Çünkü iyilikler kötülükleri giderir. Bu, öğüt alanlar için bir öğüttür.',
        ref: 'Hûd Suresi, 11/114'
      },
      hadith: {
        text: 'Nerede olursan ol Allah’a karşı sorumluluğunun bilincinde ol. Kötülüğün peşinden onu silecek bir iyilik yap ve insanlara güzel ahlâkla muamele et.',
        ref: 'Tirmizî, Birr, 55',
        book: 'Diyanet İşleri Başkanlığı • Hadislerle İslam & Riyazü’s-Salihin'
      }
    },
    {
      day: 13,
      theme: 'Gece İbadeti ve Teheccüd',
      ayah: {
        text: 'Gecenin bir kısmında da uyanarak sana mahsus fazla bir ibadet olmak üzere teheccüd namazı kıl ki, Rabbin seni Makam-ı Mahmûd’a ulaştırsın.',
        ref: 'İsrâ Suresi, 17/79'
      },
      hadith: {
        text: 'Yüce Rabbimiz, her gece, gecenin son üçte biri kaldığında rahmet nazarıyla şöyle buyurur: “Bana dua eden yok mu, duasını kabul edeyim! Benden isteyen yok mu, dilediğini vereyim! Benden mağfiret isteyen yok mu, onu bağışlayayım!”',
        ref: 'Buhârî, Deavât, 14; Müslim, Müsâfirîn, 166',
        book: 'Diyanet İşleri Başkanlığı • Hadislerle İslam, Gece İbadeti'
      }
    },
    {
      day: 14,
      theme: 'İstikrar ve Devamlılık',
      ayah: {
        text: 'Yavrum! Namazı dosdoğru kıl. İyiliği emret. Kötülükten alıkoy. Başına gelen musibetlere karşı sabırlı ol. Çünkü bunlar kesin olarak emredilmiş işlerdendir.',
        ref: 'Lokmân Suresi, 31/17'
      },
      hadith: {
        text: 'Allah katında amellerin en sevimlisi, az da olsa devamlı olanıdır.',
        ref: 'Buhârî, Rikâk, 18; Müslim, Müsâfirîn, 218',
        book: 'Diyanet İşleri Başkanlığı • Hadislerle İslam & Riyazü’s-Salihin'
      }
    },
    {
      day: 15,
      theme: 'Kulluk Bilinci',
      ayah: {
        text: 'Şüphe yok ki ben Allah’ım. Benden başka hiçbir ilâh yoktur. O hâlde bana ibadet et ve beni anmak için namaz kıl.',
        ref: 'Tâhâ Suresi, 20/14'
      },
      hadith: {
        text: 'Sabah namazının iki rekât sünneti, dünya ve içindeki her şeyden daha hayırlıdır.',
        ref: 'Müslim, Müsâfirîn, 96; Tirmizî, Salât, 190',
        book: 'Diyanet İşleri Başkanlığı • Hadislerle İslam, Nafile Namazlar'
      }
    },
    {
      day: 16,
      theme: 'İçtenlikle Zikir',
      ayah: {
        text: 'Rabbini, içinden yalvararak ve korkarak, yüksek olmayan bir sesle sabah-akşam zikret ve gafillerden olma.',
        ref: 'A‘râf Suresi, 7/205'
      },
      hadith: {
        text: 'Şüphesiz ki Allah sizin suretlerinize ve mallarınıza bakmaz, ancak kalplerinize ve amellerinize bakar.',
        ref: 'Müslim, Birr, 34',
        book: 'Diyanet İşleri Başkanlığı • Hadislerle İslam & Riyazü’s-Salihin'
      }
    },
    {
      day: 17,
      theme: 'İnfak ve Öfkeyi Yenmek',
      ayah: {
        text: 'Onlar bollukta ve darlıkta Allah yolunda harcayanlar, öfkelerini yenenler, insanları affedenlerdir. Allah, iyilik edenleri sever.',
        ref: 'Âl-i İmrân Suresi, 3/134'
      },
      hadith: {
        text: 'Güçlü kimse, insanları güreşte yenen değil, bilakis öfke anında kendisine hâkim olandır.',
        ref: 'Buhârî, Edeb, 76; Müslim, Birr, 107',
        book: 'Diyanet İşleri Başkanlığı • Hadislerle İslam, Öfke Kontrolü'
      }
    },
    {
      day: 18,
      theme: 'Yumuşak Huyluluk ve İstişare',
      ayah: {
        text: 'Allah’ın rahmeti sayesinde sen onlara karşı yumuşak davrandın... Artık sen onları affet. Onlar için Allah’tan bağışlama dile. Bir kere de karar verip azmettin mi, artık Allah’a tevekkül et. Şüphesiz Allah, tevekkül edenleri sever.',
        ref: 'Âl-i İmrân Suresi, 3/159'
      },
      hadith: {
        text: 'İnsanlara merhamet etmeyene Allah da merhamet etmez.',
        ref: 'Buhârî, Tevhîd, 2; Müslim, Fedâil, 66',
        book: 'Diyanet İşleri Başkanlığı • Hadislerle İslam, Merhamet'
      }
    },
    {
      day: 19,
      theme: 'Adalet ve İyilik',
      ayah: {
        text: 'Şüphesiz Allah, adaleti, iyilik yapmayı, yakınlara yardım etmeyi emreder; hayâsızlığı, fenalık ve azgınlığı da yasaklar. O, düşünüp tutasınız diye size öğüt veriyor.',
        ref: 'Nahl Suresi, 16/90'
      },
      hadith: {
        text: 'Sadaka vermek, maldan hiçbir şey eksiltmez.',
        ref: 'Müslim, Birr, 69',
        book: 'Diyanet İşleri Başkanlığı • Hadislerle İslam, İnfak ve Sadaka'
      }
    },
    {
      day: 20,
      theme: 'Kardeşlik ve Güven',
      ayah: {
        text: 'Müminler ancak kardeştirler, öyleyse iki kardeşinizin arasını düzeltin, Allah’a itaatsizlikten sakının ki rahmetine mazhar olasınız.',
        ref: 'Hucurât Suresi, 49/10'
      },
      hadith: {
        text: 'Sizden biriniz kendisi için istediğini mümin kardeşi için de istemedikçe iman etmiş olmaz.',
        ref: 'Buhârî, Îmân, 7; Müslim, Îmân, 71-72',
        book: 'Diyanet İşleri Başkanlığı • Hadislerle İslam, Kardeşlik'
      }
    },
    {
      day: 21,
      theme: 'Aileye ve Anne Babaya İyilik',
      ayah: {
        text: 'Rabbin, sadece kendisine kulluk etmenizi ve ana babaya iyiliği emretmiştir. Onlardan biri veya her ikisi senin yanında yaşlanırsa, kendilerine sakın “Öf!” bile deme; onları azarlama; kendilerine güzel sözler söyle!',
        ref: 'İsrâ Suresi, 17/23'
      },
      hadith: {
        text: 'Sizin en hayırlınız, ailesine karşı en hayırlı olanınızdır. Ben de aileme karşı en hayırlı olanınızım.',
        ref: 'Tirmizî, Menâkıb, 63; İbn Mâce, Nikâh, 50',
        book: 'Diyanet İşleri Başkanlığı • Hadislerle İslam, Aile Ahlâkı'
      }
    },
    {
      day: 22,
      theme: 'Tevazu ve Güzel Söz',
      ayah: {
        text: 'Rahmân’ın kulları, yeryüzünde vakar ve tevazu ile yürüyen kimselerdir. Cahiller onlara laf attıkları zaman, “selâm!” der geçerler.',
        ref: 'Furkân Suresi, 25/63'
      },
      hadith: {
        text: 'Allah’a ve âhiret gününe iman eden ya hayır söylesin ya da sussun.',
        ref: 'Buhârî, Rikâk, 23; Müslim, Îmân, 74',
        book: 'Diyanet İşleri Başkanlığı • Hadislerle İslam, Dilin Afetleri'
      }
    },
    {
      day: 23,
      theme: 'Yaratılış Gayesi',
      ayah: {
        text: 'Ben cinleri ve insanları, ancak bana kulluk etsinler diye yarattım.',
        ref: 'Zâriyât Suresi, 51/56'
      },
      hadith: {
        text: 'Din kolaydır. Bir kişi takatinin üstünde ibadete kalkışırsa din karşısında âciz kalır. Bunun için aşırıya kaçmayın, dosdoğru yolu tutun ve sevinin.',
        ref: 'Buhârî, Îmân, 29',
        book: 'Diyanet İşleri Başkanlığı • Hadislerle İslam, İbadette Ölçü'
      }
    },
    {
      day: 24,
      theme: 'Huşû ve Kurtuluş',
      ayah: {
        text: 'Müminler, gerçekten kurtuluşa ermişlerdir. Onlar ki, namazlarında derin saygı içindedirler.',
        ref: 'Mü’minûn Suresi, 23/1-2'
      },
      hadith: {
        text: 'Güzel söz ve namaza giderken atılan her adım sadakadır.',
        ref: 'Buhârî, Cihâd, 72',
        book: 'Diyanet İşleri Başkanlığı • Hadislerle İslam, Sadaka Kültürü'
      }
    },
    {
      day: 25,
      theme: 'Zamanın Kıymeti',
      ayah: {
        text: 'Andolsun zamana ki, insan gerçekten ziyan içindedir. Ancak iman edip iyi ameller işleyenler, birbirlerine hakkı tavsiye edenler ve sabrı tavsiye edenler müstesnadır.',
        ref: 'Asr Suresi, 103/1-3'
      },
      hadith: {
        text: 'İki nimet vardır ki insanların çoğu onları değerlendirme hususunda aldanmıştır: Sağlık ve boş vakit.',
        ref: 'Buhârî, Rikâk, 1; Tirmizî, Zühd, 1',
        book: 'Diyanet İşleri Başkanlığı • Hadislerle İslam, Zaman Bilinci'
      }
    },
    {
      day: 26,
      theme: 'Ümit ve İmtihan Bilinci',
      ayah: {
        text: 'Rabbin seni terk etmedi, sana darılmadı da. Muhakkak ki âhiret senin için dünyadan daha hayırlıdır. Rabbin sana mutlaka lutuflarda bulunacak, sen de memnun olacaksın.',
        ref: 'Duhâ Suresi, 93/3-5'
      },
      hadith: {
        text: 'Müminin durumu ne hoştur! Onun her işi hayırlıdır: Başına sevinecek bir hâl geldiğinde şükreder, bu onun için hayır olur. Başına bir sıkıntı geldiğinde ise sabreder, bu da onun için hayır olur.',
        ref: 'Müslim, Zühd, 64; Dârimî, Rikâk, 61',
        book: 'Diyanet İşleri Başkanlığı • Hadislerle İslam, Sabır ve Şükür'
      }
    },
    {
      day: 27,
      theme: 'Dua ve İbadetin Özü',
      ayah: {
        text: 'Onlardan, “Rabbimiz! Bize dünyada da iyilik ver, ahirette de iyilik ver ve bizi ateş azabından koru” diyenler de vardır.',
        ref: 'Bakara Suresi, 2/201'
      },
      hadith: {
        text: 'Dua ibadetin özüdür.',
        ref: 'Tirmizî, Deavât, 1; Ebû Dâvûd, Vitr, 23',
        book: 'Diyanet İşleri Başkanlığı • Hadislerle İslam, Dua Bölümü'
      }
    },
    {
      day: 28,
      theme: 'Hidayet ve Güzel Ahlâk',
      ayah: {
        text: 'Rabbimiz! Bizi hidayete erdirdikten sonra kalplerimizi eğriltme. Bize katından bir rahmet bahşet. Şüphesiz sen çok bahşedensin.',
        ref: 'Âl-i İmrân Suresi, 3/8'
      },
      hadith: {
        text: 'Kıyamet günü müminin mizanında güzel ahlâktan daha ağır bir şey yoktur.',
        ref: 'Tirmizî, Birr, 62',
        book: 'Diyanet İşleri Başkanlığı • Hadislerle İslam, Güzel Ahlâk'
      }
    },
    {
      day: 29,
      theme: 'Salât ü Selâm',
      ayah: {
        text: 'Şüphesiz Allah ve melekleri Peygamber’e salât ediyorlar. Ey iman edenler! Siz de ona salât edin, selâm edin.',
        ref: 'Ahzâb Suresi, 33/56'
      },
      hadith: {
        text: 'Bana bir kez salavât getirene Allah on kez salavât getirir (rahmet eyler).',
        ref: 'Müslim, Salât, 70; Tirmizî, Vitr, 21',
        book: 'Diyanet İşleri Başkanlığı • Hadislerle İslam, Peygamber Sevgisi'
      }
    },
    {
      day: 30,
      theme: 'Vakit Namazı ve Kur’an',
      ayah: {
        text: 'Namazı kıldınız mı, gerek ayakta, gerek otururken ve gerek yan yatarak hep Allah’ı anın. Güvene kavuştunuz mu namazı tam olarak kılın. Çünkü namaz, müminlere belirli vakitlere bağlı olarak farz kılınmıştır.',
        ref: 'Nisâ Suresi, 4/103'
      },
      hadith: {
        text: 'Sizin en hayırlınız, Kur’an’ı öğrenen ve öğretendir.',
        ref: 'Buhârî, Fedâilü’l-Kur’ân, 21; Tirmizî, Fedâilü’l-Kur’ân, 15',
        book: 'Diyanet İşleri Başkanlığı • Hadislerle İslam, C. 1, Kur’an Bölümü'
      }
    },
    {
      day: 31,
      theme: 'Doğruluk ve Tesbih',
      ayah: {
        text: 'O hâlde, Rabbini hamd ile tesbih et ve secde edenlerden ol. Ve sana ölüm gelinceye kadar Rabbine kulluk et.',
        ref: 'Hicr Suresi, 15/98-99'
      },
      hadith: {
        text: 'Doğruluktan ayrılmayın. Çünkü doğruluk iyiliğe, iyilik de cennete götürür. Din kardeşinin yüzüne tebessüm etmen de senin için bir sadakadır.',
        ref: 'Buhârî, Edeb, 69; Müslim, Birr, 105; Tirmizî, Birr, 36',
        book: 'Diyanet İşleri Başkanlığı • Hadislerle İslam & Riyazü’s-Salihin'
      }
    }
  ];

  return {
    FARD_PRAYERS,
    DEFAULT_NAFILES,
    DEFAULT_DHIKRS,
    DAILY_WISDOM
  };
})();
