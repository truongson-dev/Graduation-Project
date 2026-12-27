import { isRouteErrorResponse, useRouteError, useNavigate } from 'react-router';
import { Button } from '@/components/ui/button';
import { AlertCircle, Home, RefreshCw } from 'lucide-react';

export function RouteErrorBoundary() {
  const error = useRouteError();
  const navigate = useNavigate();

  let title = 'Không thể hiển thị trang';
  let message = 'Trang gặp sự cố khi hiển thị. Vui lòng tải lại trang hoặc quay về trang chủ rồi thử lại.';

  if (isRouteErrorResponse(error)) {
    if (error.status === 404) {
      title = '404 - Không tìm thấy trang';
      message = 'Trang bạn đang tìm kiếm không tồn tại hoặc đã được di chuyển.';
    } else if (error.status === 401) {
      title = 'Phiên đăng nhập đã hết hạn';
      message = 'Vui lòng quay về trang chủ và đăng nhập lại để tiếp tục.';
    } else if (error.status === 403) {
      title = 'Bạn chưa có quyền truy cập';
      message = 'Tài khoản của bạn không có quyền mở trang này. Vui lòng quay về trang chủ.';
    } else if (error.status === 429) {
      title = 'Có quá nhiều yêu cầu';
      message = 'Vui lòng chờ một lát rồi tải lại trang.';
    } else if (error.status >= 500) {
      title = 'Máy chủ đang gặp sự cố';
      message = 'Dịch vụ tạm thời chưa phản hồi. Vui lòng thử lại sau.';
    }
  } else if (error instanceof TypeError && error.message.includes('map is not a function')) {
    message = 'Một phần dữ liệu của trang chưa được tải đúng định dạng. Vui lòng tải lại trang.';
  }

  return (
    <div
      role="alert"
      className="min-h-screen flex items-center justify-center bg-[#f8fafc] px-4 py-12"
    >
      <div className="w-full max-w-md rounded-2xl border border-destructive/20 bg-white p-6 sm:p-8 text-center shadow-lg">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-destructive/10 text-destructive mb-4">
          <AlertCircle className="size-8" />
        </div>
        <h1 className="text-xl font-bold text-slate-900 mb-2">{title}</h1>
        <p className="text-sm text-slate-600 mb-6 leading-relaxed">{message}</p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Button
            variant="outline"
            onClick={() => window.location.reload()}
            className="w-full sm:w-auto rounded-xl border-slate-200"
          >
            <RefreshCw className="size-4 mr-2" />
            Tải lại trang
          </Button>
          <Button
            onClick={() => navigate('/')}
            className="w-full sm:w-auto rounded-xl bg-primary hover:bg-primary-2 text-primary-foreground"
          >
            <Home className="size-4 mr-2" />
            Về trang chủ
          </Button>
        </div>
      </div>
    </div>
  );
}
