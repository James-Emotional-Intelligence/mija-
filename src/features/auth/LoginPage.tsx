import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { AlertCircle, Lock, Mail, Loader } from 'lucide-react';

const loginSchema = z.object({
  email: z.string().min(1, 'Vui lòng nhập email.').email('Email không đúng định dạng.'),
  password: z.string().min(6, 'Mật khẩu phải có ít nhất 6 ký tự.'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginFormValues) => {
    setError(null);
    try {
      const session = await login(data.email, data.password);
      navigate('/dashboard/overview');
    } catch (err: any) {
      setError(err.message || 'Đăng nhập không thành công, vui lòng kiểm tra lại.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center md:text-left">
        <h2 className="text-2xl font-black text-brand-navy">Đăng nhập tài khoản</h2>
        <p className="mt-2 text-sm text-slate-500">
          Hãy nhập thông tin đăng nhập của bạn để tiếp tục
        </p>
      </div>

      {/* Global Error Banner */}
      {error && (
        <div className="p-4 bg-brand-error/10 border border-brand-error/20 text-brand-error rounded-2xl text-sm flex items-start space-x-2">
          <AlertCircle className="h-5 w-5 flex-shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {/* Email field */}
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1.5">Địa chỉ Email</label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 pointer-events-none">
              <Mail className="h-5 w-5" />
            </span>
            <input
              type="email"
              disabled={isSubmitting}
              placeholder="example@mija.edu.vn"
              {...register('email')}
              className={`w-full pl-11 pr-4 py-3 bg-slate-50 border rounded-2xl text-sm transition-all focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue focus:bg-white ${
                errors.email ? 'border-brand-error' : 'border-slate-200'
              }`}
            />
          </div>
          {errors.email && (
            <p className="mt-1.5 text-xs text-brand-error font-medium">{errors.email.message}</p>
          )}
        </div>

        {/* Password field */}
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1.5">Mật khẩu</label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 pointer-events-none">
              <Lock className="h-5 w-5" />
            </span>
            <input
              type="password"
              disabled={isSubmitting}
              placeholder="••••••••"
              {...register('password')}
              className={`w-full pl-11 pr-4 py-3 bg-slate-50 border rounded-2xl text-sm transition-all focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue focus:bg-white ${
                errors.password ? 'border-brand-error' : 'border-slate-200'
              }`}
            />
          </div>
          {errors.password && (
            <p className="mt-1.5 text-xs text-brand-error font-medium">{errors.password.message}</p>
          )}
        </div>

        {/* Forgot Password */}
        <div className="flex justify-end">
          <Link
            to="/forgot-password"
            className="text-xs font-semibold text-brand-blue hover:underline"
          >
            Quên mật khẩu?
          </Link>
        </div>

        {/* Submit button */}
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full py-3.5 rounded-2xl bg-brand-blue hover:bg-brand-blue/95 text-white font-bold text-sm shadow-lg hover:shadow-brand-blue/20 transition-all flex items-center justify-center cursor-pointer"
        >
          {isSubmitting ? (
            <>
              <Loader className="animate-spin h-5 w-5 mr-2" />
              Đang xác thực...
            </>
          ) : (
            'Đăng nhập ngay'
          )}
        </button>
      </form>

      {/* Register Redirect */}
      <div className="text-center pt-2">
        <p className="text-sm text-slate-500">
          Chưa có tài khoản?{' '}
          <Link to="/register" className="font-bold text-brand-navy hover:text-brand-blue transition-colors">
            Đăng ký miễn phí
          </Link>
        </p>
      </div>
    </div>
  );
};
