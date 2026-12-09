import { redirect } from 'next/navigation';

const validConditions = ['layak_pakai', 'rusak_ringan', 'rusak_berat'];

export default function ConditionGuidePage({ searchParams }: { searchParams: { condition?: string } }) {
  const condition = searchParams.condition;
  redirect(condition && validConditions.includes(condition) ? `/donate?condition=${condition}` : '/donate');
}
