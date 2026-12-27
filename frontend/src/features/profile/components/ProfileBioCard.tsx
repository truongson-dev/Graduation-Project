import { useState, type FormEvent } from 'react';
import { Loader2, Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/components/ui/sonner';
import { getApiError } from '@/core/api/client';
import { useUpdateProfileMutation } from '../api/useProfile';

const MAX_BIO_LENGTH = 280;

interface ProfileBioCardProps {
  bio?: string | null;
  isOwnProfile: boolean;
}

export function ProfileBioCard({ bio, isOwnProfile }: ProfileBioCardProps) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);
  const updateProfile = useUpdateProfileMutation();

  const openEditor = () => {
    setDraft(bio ?? '');
    setError(null);
    setOpen(true);
  };

  const submitBio = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (updateProfile.isPending) return;
    setError(null);
    try {
      await updateProfile.mutateAsync({ bio: draft.trim() || null });
      setOpen(false);
      toast.success('Đã cập nhật giới thiệu');
    } catch (mutationError) {
      const apiError = getApiError(mutationError, 'Không thể lưu giới thiệu. Vui lòng thử lại.');
      setError(apiError.fields.bio ?? apiError.message);
    }
  };

  return (
    <section
      className="rounded-[20px] border border-slate-200 bg-white p-5 sm:p-6"
      aria-label="Giới thiệu"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-lg font-semibold text-slate-900">Giới thiệu</h2>
        {isOwnProfile && (
          <button
            type="button"
            onClick={openEditor}
            aria-label="Chỉnh sửa giới thiệu"
            className="grid size-9 cursor-pointer place-items-center rounded-full text-slate-500 transition-colors hover:bg-brand-50 hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-brand-600"
          >
            <Pencil className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>
      <p className="mt-3 whitespace-pre-line break-words text-sm leading-relaxed text-slate-600">
        {bio || 'Thêm vài dòng giới thiệu về bản thân và mục tiêu học tập của bạn.'}
      </p>

      {isOwnProfile && (
        <Dialog
          open={open}
          onOpenChange={(nextOpen) => !updateProfile.isPending && setOpen(nextOpen)}
        >
          <DialogContent className="rounded-2xl p-5 sm:max-w-lg sm:p-6">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold text-slate-900">
                Chỉnh sửa giới thiệu
              </DialogTitle>
            </DialogHeader>
            <form className="space-y-4" onSubmit={submitBio}>
              <div className="space-y-2">
                <Label htmlFor="profile-bio">Nội dung giới thiệu</Label>
                <Textarea
                  id="profile-bio"
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  maxLength={MAX_BIO_LENGTH}
                  disabled={updateProfile.isPending}
                  placeholder="Chia sẻ về bản thân và mục tiêu học tập của bạn..."
                  className="min-h-32 resize-y rounded-xl border-slate-200 bg-white"
                  aria-describedby="profile-bio-length"
                  aria-invalid={Boolean(error)}
                />
                <p
                  id="profile-bio-length"
                  className="text-right text-xs tabular-nums text-slate-500"
                >
                  {draft.length}/{MAX_BIO_LENGTH}
                </p>
              </div>
              {error && (
                <p role="alert" className="text-sm text-red-600">
                  {error}
                </p>
              )}
              <DialogFooter className="mx-0 mb-0 border-0 bg-transparent p-0">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setOpen(false)}
                  disabled={updateProfile.isPending}
                  className="rounded-xl"
                >
                  Hủy
                </Button>
                <Button
                  type="submit"
                  disabled={updateProfile.isPending}
                  className="rounded-xl bg-primary text-primary-foreground"
                >
                  {updateProfile.isPending && (
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  )}
                  Lưu thay đổi
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </section>
  );
}
