import { useLocalSearchParams } from 'expo-router';

import { RoutePlaceholder } from '@/components/route-placeholder';

export default function PatternEditingRoute() {
  const { mode } = useLocalSearchParams<{ mode?: string }>();

  // TODO: Copy the source Pattern definition after its editing schema exists.
  return <RoutePlaceholder name={mode === 'remix' ? 'Remix' : 'Pattern Editing'} />;
}