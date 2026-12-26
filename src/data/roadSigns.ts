export type SignCategory = 'speed' | 'zone' | 'prohibition' | 'warning';

export type SignVisualKind =
  | 'speed_limit'
  | 'end_speed_limit'
  | 'urban_enter'
  | 'urban_exit'
  | 'no_overtaking'
  | 'no_uturn'
  | 'no_entry'
  | 'no_motorbike'
  | 'stop'
  | 'yield'
  | 'school_zone'
  | 'pedestrian'
  | 'curve'
  | 'speed_bump'
  | 'slippery'
  | 'camera';

export interface RoadSignEntry {
  id: string;
  code: string;
  category: SignCategory;
  visual: SignVisualKind;
  value?: number;
  titleKm: string;
  titleEn: string;
  descriptionKm: string;
  appliesToKm: string;
  vietnamNoteKm: string;
}

export const SIGN_CATEGORY_LABELS: Record<
  'all' | SignCategory,
  {km: string; en: string}
> = {
  all: {km: 'ទាំងអស់', en: 'All'},
  speed: {km: 'ផ្លាកល្បឿន', en: 'Speed'},
  zone: {km: 'តំបន់ផ្លូវ', en: 'Zones'},
  prohibition: {km: 'ហាមឃាត់', en: 'Prohibition'},
  warning: {km: 'ប្រុងប្រយ័ត្ន', en: 'Warning'},
};

export const ROAD_SIGNS_CATALOG: RoadSignEntry[] = [
  {
    id: 'speed-30',
    code: 'R30',
    category: 'speed',
    visual: 'speed_limit',
    value: 30,
    titleKm: 'កំណត់ល្បឿនអតិបរមា 30 km/h',
    titleEn: 'Maximum Speed 30 km/h',
    descriptionKm: 'ប្រើនៅមុខសាលារៀន មន្ទីរពេទ្យ ផ្សារ ឬផ្លូវកំពុងជួសជុល។',
    appliesToKm: 'ឡាន តាក់ស៊ី ម៉ូតូ',
    vietnamNoteKm: 'VN (P.127): ផ្លាកលេខ 30 ត្រូវបន្ថយល្បឿនជាបន្ទាន់។',
  },
  {
    id: 'speed-40',
    code: 'R40',
    category: 'speed',
    visual: 'speed_limit',
    value: 40,
    titleKm: 'កំណត់ល្បឿនអតិបរមា 40 km/h',
    titleEn: 'Maximum Speed 40 km/h',
    descriptionKm: 'ល្បឿនស្តង់ដារក្នុងតំបន់ទីប្រជុំជន ឬផ្លូវតូចក្នុងក្រុង។',
    appliesToKm: 'ឡាន តាក់ស៊ី ម៉ូតូ',
    vietnamNoteKm: 'VN (P.127): ប្រើញឹកញាប់មុនផ្លូវកែង ឬស្ពានតូច។',
  },
  {
    id: 'speed-50',
    code: 'R50',
    category: 'speed',
    visual: 'speed_limit',
    value: 50,
    titleKm: 'កំណត់ល្បឿនអតិបរមា 50 km/h',
    titleEn: 'Maximum Speed 50 km/h',
    descriptionKm: 'ផ្លូវមេក្នុងក្រុង ឬផ្លូវម៉ូតូក្រៅទីប្រជុំជន។',
    appliesToKm: 'ឡាន តាក់ស៊ី ម៉ូតូ',
    vietnamNoteKm: 'VN: ក្នុងទីប្រជុំជន ផ្លូវគ្មានទ្រូងបំបែក កំណត់ 50 km/h។',
  },
  {
    id: 'speed-60',
    code: 'R60',
    category: 'speed',
    visual: 'speed_limit',
    value: 60,
    titleKm: 'កំណត់ល្បឿនអតិបរមា 60 km/h',
    titleEn: 'Maximum Speed 60 km/h',
    descriptionKm: 'ផ្លូវជាតិសម្រាប់ម៉ូតូ ឬផ្លូវខេត្តសម្រាប់រថយន្ត និងតាក់ស៊ី។',
    appliesToKm: 'ឡាន តាក់ស៊ី ម៉ូតូ',
    vietnamNoteKm: 'VN: ផ្លូវមានទ្រូងបំបែកក្នុងក្រុង កំណត់ 60 km/h។',
  },
  {
    id: 'speed-70',
    code: 'R70',
    category: 'speed',
    visual: 'speed_limit',
    value: 70,
    titleKm: 'កំណត់ល្បឿនអតិបរមា 70 km/h',
    titleEn: 'Maximum Speed 70 km/h',
    descriptionKm: 'ផ្លូវជាតិមុនចូលតំបន់ទីប្រជុំជន ឬកំណាត់ផ្លូវកោងធំៗ។',
    appliesToKm: 'ឡាន តាក់ស៊ី',
    vietnamNoteKm: 'VN: ផ្លូវក្រៅទីប្រជុំជនសម្រាប់ម៉ូតូមានទ្រូងបំបែក 70 km/h។',
  },
  {
    id: 'speed-80',
    code: 'R80',
    category: 'speed',
    visual: 'speed_limit',
    value: 80,
    titleKm: 'កំណត់ល្បឿនអតិបរមា 80 km/h',
    titleEn: 'Maximum Speed 80 km/h',
    descriptionKm: 'ល្បឿនអតិបរមាលើផ្លូវជាតិធំៗសម្រាប់ឡាន និងតាក់ស៊ី។',
    appliesToKm: 'ឡាន តាក់ស៊ី',
    vietnamNoteKm: 'VN: ផ្លូវក្រៅទីប្រជុំជនគ្មានទ្រូងបំបែក រថយន្ត 80 km/h។',
  },
  {
    id: 'speed-90',
    code: 'R90',
    category: 'speed',
    visual: 'speed_limit',
    value: 90,
    titleKm: 'កំណត់ល្បឿនអតិបរមា 90 km/h',
    titleEn: 'Maximum Speed 90 km/h',
    descriptionKm: 'ផ្លូវជាតិធំមានទ្រូងផ្លូវបំបែកទិសដៅច្បាស់លាស់។',
    appliesToKm: 'ឡាន តាក់ស៊ី',
    vietnamNoteKm: 'VN: ផ្លូវក្រៅទីប្រជុំជនមានទ្រូងបំបែក រថយន្ត 90 km/h។',
  },
  {
    id: 'speed-100',
    code: 'R100',
    category: 'speed',
    visual: 'speed_limit',
    value: 100,
    titleKm: 'កំណត់ល្បឿនអតិបរមា 100 km/h',
    titleEn: 'Maximum Speed 100 km/h',
    descriptionKm: 'គន្លងផ្លូវល្បឿនលឿនកម្រិតមធ្យម ឬអាកាសធាតុមានភ្លៀង។',
    appliesToKm: 'ឡាន តាក់ស៊ី',
    vietnamNoteKm: 'VN: ប្រើលើផ្លូវល្បឿនលឿន 2 គន្លងគ្មានគន្លងសង្គ្រោះបន្ទាន់។',
  },
  {
    id: 'speed-120',
    code: 'R120',
    category: 'speed',
    visual: 'speed_limit',
    value: 120,
    titleKm: 'កំណត់ល្បឿនអតិបរមា 120 km/h',
    titleEn: 'Maximum Speed 120 km/h',
    descriptionKm: 'ល្បឿនខ្ពស់បំផុតលើផ្លូវល្បឿនលឿន (រថយន្តធុនតូច និងតាក់ស៊ី)។',
    appliesToKm: 'ឡាន តាក់ស៊ី',
    vietnamNoteKm: 'VN: ផ្លូវល្បឿនលឿនស្តង់ដារខ្ពស់បំផុត 120 km/h។',
  },
  {
    id: 'end-speed-60',
    code: 'DP.134',
    category: 'zone',
    visual: 'end_speed_limit',
    value: 60,
    titleKm: 'ផុតកំណត់ល្បឿនអតិបរមា',
    titleEn: 'End of Speed Limit',
    descriptionKm: 'អាចបង្កើនល្បឿនតាមច្បាប់ទូទៅនៃប្រភេទផ្លូវបានឡើងវិញ។',
    appliesToKm: 'ឡាន តាក់ស៊ី ម៉ូតូ',
    vietnamNoteKm: 'VN (DP.134): ផ្លាកពណ៌សមានឆ្នូតខ្មៅកាត់ទ្រេត។',
  },
  {
    id: 'urban-enter',
    code: 'R.420',
    category: 'zone',
    visual: 'urban_enter',
    titleKm: 'ចូលតំបន់ទីប្រជុំជន',
    titleEn: 'Start of Built-Up Area',
    descriptionKm: 'ចាប់ផ្តើមតំបន់មានផ្ទះប្រជាជន ត្រូវបន្ថយល្បឿនភ្លាម។',
    appliesToKm: 'ឡាន តាក់ស៊ី ម៉ូតូ',
    vietnamNoteKm: 'VN (R.420): ពេលឃើញផ្លាកនេះ ត្រូវគោរពល្បឿនក្នុងក្រុង។',
  },
  {
    id: 'urban-exit',
    code: 'R.421',
    category: 'zone',
    visual: 'urban_exit',
    titleKm: 'ចេញផុតតំបន់ទីប្រជុំជន',
    titleEn: 'End of Built-Up Area',
    descriptionKm: 'ចេញផុតតំបន់ទីប្រជុំជន អាចបើកបរតាមល្បឿនផ្លូវជាតិបាន។',
    appliesToKm: 'ឡាន តាក់ស៊ី ម៉ូតូ',
    vietnamNoteKm: 'VN (R.421): មានបន្ទាត់ក្រហមកាត់ទ្រេតលើរូបអគារ។',
  },
  {
    id: 'no-overtaking',
    code: 'P.125',
    category: 'prohibition',
    visual: 'no_overtaking',
    titleKm: 'ហាមជែង',
    titleEn: 'No Overtaking',
    descriptionKm: 'ហាមវ៉ាជែងយានយន្តខាងមុខ ជាពិសេសនៅផ្លូវកោង និងលើស្ពាន។',
    appliesToKm: 'ឡាន តាក់ស៊ី ម៉ូតូ',
    vietnamNoteKm: 'VN (P.125): មានផ្លាកបំបែកហាមជែងដាច់ខាត។',
  },
  {
    id: 'no-uturn',
    code: 'P.124',
    category: 'prohibition',
    visual: 'no_uturn',
    titleKm: 'ហាមបត់ត្រឡប់ក្រោយ',
    titleEn: 'No U-Turn',
    descriptionKm: 'ហាមបត់ក្បាលរថយន្ត ឬម៉ូតូត្រឡប់ក្រោយនៅទីតាំងនេះ។',
    appliesToKm: 'ឡាន តាក់ស៊ី ម៉ូតូ',
    vietnamNoteKm: 'VN (P.124a): រកកន្លែងមានផ្លាកអនុញ្ញាតបត់ត្រឡប់ក្រោយ។',
  },
  {
    id: 'no-entry',
    code: 'P.102',
    category: 'prohibition',
    visual: 'no_entry',
    titleKm: 'ហាមចូល (ផ្លូវមួយទិស)',
    titleEn: 'No Entry',
    descriptionKm: 'ហាមយានយន្តគ្រប់ប្រភេទបើកបរចូលទៅទិសដៅខាងមុខ។',
    appliesToKm: 'ឡាន តាក់ស៊ី ម៉ូតូ',
    vietnamNoteKm: 'VN (P.102): រង្វង់ក្រហមមានរបារពណ៌សផ្តេក។',
  },
  {
    id: 'no-motorbike',
    code: 'P.104',
    category: 'prohibition',
    visual: 'no_motorbike',
    titleKm: 'ហាមម៉ូតូចូល',
    titleEn: 'No Motorcycles',
    descriptionKm: 'ផ្លូវល្បឿនលឿន ឬគន្លងរថយន្តដែលហាមម៉ូតូបើកបរចូល។',
    appliesToKm: 'ម៉ូតូ',
    vietnamNoteKm: 'VN (P.104): តែងតែដាក់នៅច្រកចូលផ្លូវល្បឿនលឿន។',
  },
  {
    id: 'stop-sign',
    code: 'R.122',
    category: 'prohibition',
    visual: 'stop',
    titleKm: 'ឈប់ (STOP)',
    titleEn: 'Stop Sign',
    descriptionKm: 'ត្រូវឈប់យានយន្តទាំងស្រុង មុនបន្តដំណើរឆ្លងផ្លូវបំបែក។',
    appliesToKm: 'ឡាន តាក់ស៊ី ម៉ូតូ',
    vietnamNoteKm: 'VN (R.122): ផ្លាកប្រាំបីជ្រុងពណ៌ក្រហម។',
  },
  {
    id: 'school-warning',
    code: 'W.225',
    category: 'warning',
    visual: 'school_zone',
    titleKm: 'ប្រយ័ត្នកុមារ / សាលារៀន',
    titleEn: 'Children / School Ahead',
    descriptionKm: 'បន្ថយល្បឿន និងត្រៀមចាប់ហ្វ្រាំងនៅជិតសាលារៀន។',
    appliesToKm: 'ឡាន តាក់ស៊ី ម៉ូតូ',
    vietnamNoteKm: 'VN (W.225): ប្រុងប្រយ័ត្នសិស្សឆ្លងផ្លូវ។',
  },
  {
    id: 'pedestrian-warning',
    code: 'W.224',
    category: 'warning',
    visual: 'pedestrian',
    titleKm: 'ផ្លូវអ្នកថ្មើរជើងឆ្លងកាត់',
    titleEn: 'Pedestrian Crossing Ahead',
    descriptionKm: 'ផ្តល់អាទិភាពជូនអ្នកថ្មើរជើងឆ្លងកាត់លើគំនូសសេះបង្កង់។',
    appliesToKm: 'ឡាន តាក់ស៊ី ម៉ូតូ',
    vietnamNoteKm: 'VN (W.224): បន្ថយល្បឿនពេលជិតដល់គំនូសឆ្លងផ្លូវ។',
  },
  {
    id: 'curve-warning',
    code: 'W.201',
    category: 'warning',
    visual: 'curve',
    titleKm: 'ផ្លូវកោងគ្រោះថ្នាក់',
    titleEn: 'Sharp Curve Ahead',
    descriptionKm: 'បន្ថយល្បឿនមុនចូលផ្លូវកោង និងរក្សាគន្លងផ្លូវខ្លួនឯង។',
    appliesToKm: 'ឡាន តាក់ស៊ី ម៉ូតូ',
    vietnamNoteKm: 'VN (W.201): ហាមជែងនៅត្រង់ផ្លូវកោង។',
  },
  {
    id: 'bump-warning',
    code: 'W.221',
    category: 'warning',
    visual: 'speed_bump',
    titleKm: 'ទួលបន្ថយល្បឿនខាងមុខ',
    titleEn: 'Speed Bump Ahead',
    descriptionKm: 'មានទួលបន្ថយល្បឿន ឬផ្លូវរលាក់នៅខាងមុខ។',
    appliesToKm: 'ឡាន តាក់ស៊ី ម៉ូតូ',
    vietnamNoteKm: 'VN (W.221b): ប្រយ័ត្នរថយន្តលោត និងម៉ូតូរអិល។',
  },
  {
    id: 'speed-camera',
    code: 'CAM',
    category: 'warning',
    visual: 'camera',
    titleKm: 'តំបន់មានកាមេរ៉ាចាប់ល្បឿន',
    titleEn: 'Speed Camera / Radar',
    descriptionKm: 'រក្សាល្បឿនមិនឱ្យលើសផ្លាកកំណត់នៅកំណាត់ផ្លូវនេះ។',
    appliesToKm: 'ឡាន តាក់ស៊ី ម៉ូតូ',
    vietnamNoteKm: 'ផ្លូវជាតិ និងផ្លូវល្បឿនលឿនភាគច្រើនមានកាមេរ៉ាចាប់ល្បឿន។',
  },
];

export const SPEED_LIMIT_MATRIX = [
  {
    zoneKm: 'តំបន់សាលារៀន / មន្ទីរពេទ្យ',
    carKm: '30 km/h',
    motoKm: '30 km/h',
    regionalRef: '30 km/h',
  },
  {
    zoneKm: 'ក្នុងទីប្រជុំជន (គ្មានទ្រូងបំបែក)',
    carKm: '40 km/h',
    motoKm: '40 km/h',
    regionalRef: 'VN: 50 km/h',
  },
  {
    zoneKm: 'ក្រៅទីប្រជុំជន / ផ្លូវខេត្ត',
    carKm: '60 km/h',
    motoKm: '50 km/h',
    regionalRef: 'VN: 60–80 km/h',
  },
  {
    zoneKm: 'ផ្លូវជាតិ',
    carKm: '80–90 km/h',
    motoKm: '60 km/h',
    regionalRef: 'VN: 70–90 km/h',
  },
  {
    zoneKm: 'ផ្លូវល្បឿនលឿន (Expressway)',
    carKm: '120 km/h',
    motoKm: 'ហាមចូល',
    regionalRef: 'VN: 80–120 km/h',
  },
];
