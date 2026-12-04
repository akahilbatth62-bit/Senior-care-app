import { useParams } from 'react-router-dom';
import { useAuth } from './useAuth';
import { useApi } from './useApi';
import { usersApi } from '../api/endpoints';

/**
 * Health pages serve two audiences:
 *   /health/medications              -> a senior looking at their OWN data (isOwner = true)
 *   /seniors/:seniorId/medications   -> a caregiver the senior granted access to
 * This hook works out whose data to load and whether editing is allowed in the UI.
 * (The server enforces the same rules – the UI just hides buttons that would fail.)
 */
export function useSeniorContext() {
  const { seniorId: paramId } = useParams();
  const { user } = useAuth();
  const seniorId = paramId || user._id;
  const isOwner = seniorId === user._id;
  const senior = useApi(
    () => (isOwner ? Promise.resolve({ user }) : usersApi.getPublic(seniorId)),
    [seniorId, isOwner],
  );
  const name = isOwner ? 'My' : senior.data ? `${senior.data.user.name}'s` : '';
  const basePath = isOwner ? '/health' : `/seniors/${seniorId}`;
  return { seniorId, isOwner, possessive: name, basePath };
}
