import React from 'react';

interface ServerUnavailableProps {
  onRetry?: () => void;
  isRetrying?: boolean;
  message?: string;
}

export const ServerUnavailable: React.FC<ServerUnavailableProps> = ({
  onRetry,
  isRetrying = false,
  message = 'Không thể kết nối máy chủ MIJA. Đang tự động kết nối lại...',
}) => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-900 text-white p-4">
      <div className="max-w-md w-full bg-slate-800 border border-slate-700 rounded-3xl p-8 text-center space-y-6 shadow-2xl">
        <div className="w-16 h-16 bg-amber-500/20 text-amber-400 rounded-2xl flex items-center justify-center mx-auto text-3xl animate-pulse">
          🔌
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl font-bold tracking-tight">Kết nối máy chủ gián đoạn</h2>
          <p className="text-slate-400 text-sm leading-relaxed">{message}</p>
        </div>
        <div className="pt-2 flex flex-col items-center space-y-3">
          {onRetry && (
            <button
              onClick={onRetry}
              disabled={isRetrying}
              className="px-6 py-3 bg-brand-blue hover:bg-brand-blue/90 disabled:opacity-50 text-white font-medium rounded-xl transition shadow-lg w-full flex items-center justify-center space-x-2"
            >
              {isRetrying ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Đang thử lại...</span>
                </>
              ) : (
                <span>Thử kết nối lại</span>
              )}
            </button>
          )}
          <p className="text-xs text-slate-500">
            Phiên đăng nhập của bạn được bảo lưu an toàn. Vui lòng không làm mới lại trang.
          </p>
        </div>
      </div>
    </div>
  );
};
