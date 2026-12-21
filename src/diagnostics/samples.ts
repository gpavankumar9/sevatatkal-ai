import type { InterfaceLanguage } from '../i18n'

export type SampleValues = { name: string; location: string; age: string; income: string }

export const samples: Record<InterfaceLanguage, SampleValues> = {
  'en-US': { name: 'Margaret Wilson', location: 'Boston', age: '65', income: '80000' },
  'te-IN': { name: 'లక్ష్మి దేవి', location: 'హైదరాబాద్', age: '65', income: '80000' },
  'hi-IN': { name: 'सुनीता देवी', location: 'पटना', age: '65', income: '80000' },
}
