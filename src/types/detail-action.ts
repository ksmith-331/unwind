export type DetailActionId =
  | 'start'
  | 'continue'
  | 'edit'
  | 'complete'
  | 'save'
  | 'remove-saved'
  | 'restart'
  | 'remix'
  | 'delete'
  | 'duplicate';

export type DetailAction = {
  id: DetailActionId;
  label: string;
};
