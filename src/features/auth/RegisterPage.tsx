import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Lock, Mail, Phone, CheckCircle, Loader } from 'lucide-react';

const registerSchema = z.object({
  firstName: z.string().min(1, 'Họ đệm không được để trống.'),
  lastName: z.string().min(1, 'Tên không được để trống.'),
  phone: z.string().regex(/^(0[35789][0-9]{8})?$/, 'Số điện thoại không hợp lệ (10 số, đầu 03/05/07/08/09).').or(z.literal('')),
  email: z.string().min(1, 'Vui lòng nhập email.').email('Email không đúng định dạng.'),
  password: z.string().min(8, 'Mật khẩu phải có ít nhất 8 ký tự.'),
  confirmPassword: z.string().min(1, 'Vui lòng xác nhận mật khẩu.'),
  role: z.enum(['school_admin', 'teacher', 'student', 'parent']),
  schoolName: z.string().optional(),
  schoolCode: z.string().optional(),
  classCode: z.string().optional(),
  parentCode: z.string().optional(),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Mật khẩu xác nhận không khớp.',
  path: ['confirmPassword'],
}).superRefine((data, ctx) => {
  if (data.role === 'school_admin') {
    if (!data.schoolName || data.schoolName.trim().length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Tên trường không được để trống.',
        path: ['schoolName'],
      });
    }
    if (!data.schoolCode || data.schoolCode.trim().length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Mã trường không được để trống.',
        path: ['schoolCode'],
      });
    }
  } else if (data.role === 'teacher') {
    if (!data.schoolCode || data.schoolCode.trim().length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Mã trường không được để trống.',
        path: ['schoolCode'],
      });
    }
  } else if (data.role === 'student') {
    if (!data.classCode || data.classCode.trim().length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Mã lớp không được để trống.',
        path: ['classCode'],
      });
    }
  } else if (data.role === 'parent') {
    if (!data.parentCode || data.parentCode.trim().length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Mã liên kết học sinh không được để trống.',
        path: ['parentCode'],
      });
    }
  }
});

type RegisterFormValues = z.infer<typeof registerSchema>;

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<boolean>(false);
  const [registeredParentCode, setRegisteredParentCode] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      role: 'student',
      firstName: '',
      lastName: '',
      phone: '',
      email: '',
      password: '',
      confirmPassword: '',
      schoolName: '',
      schoolCode: '',
      classCode: '',
      parentCode: '',
    }
  });

  const selectedRole = watch('role');

  const onSubmit = async (data: RegisterFormValues) => {
    setError(null);
    try {
      const res = await fetch('/api/v1/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: data.email,
          password: data.password,
          firstName: data.firstName,
          lastName: data.lastName,
          phone: data.phone || undefined,
          role: data.role,
          schoolName: data.schoolName || undefined,
          schoolCode: data.schoolCode || undefined,
          classCode: data.classCode || undefined,
          parentCode: data.parentCode || undefined,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message || 'Đăng ký tài khoản thất bại.');
      }

      if (json.data?.parentCode) {
        setRegisteredParentCode(json.data.parentCode);
      }
      setSuccess(true);
      // Give students extra time (5 seconds instead of 3) to copy their parent link code if present
      const redirectTimeout = json.data?.parentCode ? 8000 : 3000;
      setTimeout(() => {
        navigate('/login');
      }, redirectTimeout);
    } catch (err: any) {
      setError(err.message || 'Đăng ký thất bại, vui lòng thử lại.');
    }
  };

  if (success) {
    return (
      <div className="text-center space-y-4 py-6">
        <div className="inline-flex items-center justify-center p-3 bg-brand-success/10 text-brand-success rounded-full">
          <CheckCircle className="h-12 w-12" />
        </div>
        <h3 className="text-xl font-bold text-brand-navy">Đăng ký thành công!</h3>
        
        {registeredParentCode && (
          <div className="p-4 bg-brand-blue/5 border border-brand-blue/15 rounded-2xl max-w-sm mx-auto my-3 text-left">
            <p className="text-xs font-bold text-brand-blue uppercase tracking-wider mb-1">Mã liên kết phụ huynh</p>
            <p className="text-lg font-black text-brand-navy font-mono selection:bg-brand-blue/20">{registeredParentCode}</p>
            <p className="text-xs text-slate-500 mt-2">
              Hãy gửi mã này cho phụ huynh của bạn để họ có thể đăng ký tài khoản liên kết và theo dõi kết quả học tập.
            </p>
          </div>
        )}

        <p className="text-sm text-slate-500 max-w-sm mx-auto">
          Tài khoản của bạn đã được tạo. Bạn đang được tự động chuyển hướng sang trang đăng nhập...
        </p>
        <div className="pt-2">
          <Link to="/login" className="text-sm font-semibold text-brand-blue hover:underline">
            Bấm vào đây nếu trình duyệt không tự chuyển hướng
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center md:text-left">
        <h2 className="text-2xl font-black text-brand-navy font-sans">Đăng ký tài khoản</h2>
        <p className="mt-2 text-sm text-slate-500">
          Tạo tài khoản học tập thông minh MIJA miễn phí ngay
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
        {/* Name Fields (Grid) */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Họ đệm</label>
            <input
              type="text"
              disabled={isSubmitting}
              placeholder="Nguyễn Hoàng"
              {...register('firstName')}
              className={`w-full px-4 py-3 bg-slate-50 border rounded-2xl text-sm transition-all focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue focus:bg-white ${
                errors.firstName ? 'border-brand-error' : 'border-slate-200'
              }`}
            />
            {errors.firstName && (
              <p className="mt-1.5 text-xs text-brand-error font-medium">{errors.firstName.message}</p>
            )}
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Tên</label>
            <input
              type="text"
              disabled={isSubmitting}
              placeholder="Học"
              {...register('lastName')}
              className={`w-full px-4 py-3 bg-slate-50 border rounded-2xl text-sm transition-all focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue focus:bg-white ${
                errors.lastName ? 'border-brand-error' : 'border-slate-200'
              }`}
            />
            {errors.lastName && (
              <p className="mt-1.5 text-xs text-brand-error font-medium">{errors.lastName.message}</p>
            )}
          </div>
        </div>

        {/* Role Selector */}
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-2">Loại tài khoản</label>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { id: 'school_admin', label: 'Nhà trường', icon: '🏫' },
              { id: 'teacher', label: 'Giáo viên', icon: '🧑‍🏫' },
              { id: 'student', label: 'Học sinh', icon: '🎒' },
              { id: 'parent', label: 'Phụ huynh', icon: '👪' },
            ].map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  setValue('role', r.id as any);
                  setValue('schoolName', '');
                  setValue('schoolCode', '');
                  setValue('classCode', '');
                  setValue('parentCode', '');
                }}
                className={`py-3 px-2 flex flex-col items-center justify-center border rounded-2xl transition-all cursor-pointer ${
                  selectedRole === r.id
                    ? 'border-brand-navy bg-brand-navy/5 text-brand-navy ring-2 ring-brand-navy/10'
                    : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600'
                }`}
              >
                <span className="text-2xl mb-1">{r.icon}</span>
                <span className="text-xs font-bold">{r.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Conditional Fields based on selected role */}
        {selectedRole === 'school_admin' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-slate-50 border border-slate-100 rounded-2xl">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">Tên trường học</label>
              <input
                type="text"
                placeholder="Ví dụ: THPT Mija"
                {...register('schoolName')}
                className={`w-full px-4 py-3 bg-white border rounded-2xl text-sm transition-all focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue ${
                  errors.schoolName ? 'border-brand-error' : 'border-slate-200'
                }`}
              />
              {errors.schoolName && (
                <p className="mt-1.5 text-xs text-brand-error font-medium">{errors.schoolName.message}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">Mã trường (Do bạn tự đặt)</label>
              <input
                type="text"
                placeholder="Ví dụ: THPT-MIJA"
                {...register('schoolCode')}
                className={`w-full px-4 py-3 bg-white border rounded-2xl text-sm transition-all focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue ${
                  errors.schoolCode ? 'border-brand-error' : 'border-slate-200'
                }`}
              />
              {errors.schoolCode && (
                <p className="mt-1.5 text-xs text-brand-error font-medium">{errors.schoolCode.message}</p>
              )}
            </div>
          </div>
        )}

        {selectedRole === 'teacher' && (
          <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl">
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Mã trường (Do nhà trường cung cấp)</label>
            <input
              type="text"
              placeholder="Nhập mã trường học của bạn"
              {...register('schoolCode')}
              className={`w-full px-4 py-3 bg-white border rounded-2xl text-sm transition-all focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue ${
                errors.schoolCode ? 'border-brand-error' : 'border-slate-200'
              }`}
            />
            {errors.schoolCode && (
              <p className="mt-1.5 text-xs text-brand-error font-medium">{errors.schoolCode.message}</p>
            )}
          </div>
        )}

        {selectedRole === 'student' && (
          <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl">
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Mã lớp học (Do giáo viên cung cấp)</label>
            <input
              type="text"
              placeholder="Nhập mã lớp học của bạn"
              {...register('classCode')}
              className={`w-full px-4 py-3 bg-white border rounded-2xl text-sm transition-all focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue ${
                errors.classCode ? 'border-brand-error' : 'border-slate-200'
              }`}
            />
            {errors.classCode && (
              <p className="mt-1.5 text-xs text-brand-error font-medium">{errors.classCode.message}</p>
            )}
          </div>
        )}

        {selectedRole === 'parent' && (
          <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl">
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Mã liên kết học sinh (Do học sinh cung cấp)</label>
            <input
              type="text"
              placeholder="Ví dụ: PAR-12345"
              {...register('parentCode')}
              className={`w-full px-4 py-3 bg-white border rounded-2xl text-sm transition-all focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue ${
                errors.parentCode ? 'border-brand-error' : 'border-slate-200'
              }`}
            />
            {errors.parentCode && (
              <p className="mt-1.5 text-xs text-brand-error font-medium">{errors.parentCode.message}</p>
            )}
          </div>
        )}

        {/* Phone Field */}
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1.5">Số điện thoại</label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 pointer-events-none">
              <Phone className="h-5 w-5" />
            </span>
            <input
              type="text"
              disabled={isSubmitting}
              placeholder="0987654321"
              {...register('phone')}
              className={`w-full pl-11 pr-4 py-3 bg-slate-50 border rounded-2xl text-sm transition-all focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue focus:bg-white ${
                errors.phone ? 'border-brand-error' : 'border-slate-200'
              }`}
            />
          </div>
          {errors.phone && (
            <p className="mt-1.5 text-xs text-brand-error font-medium">{errors.phone.message}</p>
          )}
        </div>

        {/* Email Field */}
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1.5">Địa chỉ Email</label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 pointer-events-none">
              <Mail className="h-5 w-5" />
            </span>
            <input
              type="email"
              disabled={isSubmitting}
              placeholder="hocsinh@mija.edu.vn"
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

        {/* Passwords (Grid) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Xác nhận</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 pointer-events-none">
                <Lock className="h-5 w-5" />
              </span>
              <input
                type="password"
                disabled={isSubmitting}
                placeholder="••••••••"
                {...register('confirmPassword')}
                className={`w-full pl-11 pr-4 py-3 bg-slate-50 border rounded-2xl text-sm transition-all focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue focus:bg-white ${
                  errors.confirmPassword ? 'border-brand-error' : 'border-slate-200'
                }`}
              />
            </div>
            {errors.confirmPassword && (
              <p className="mt-1.5 text-xs text-brand-error font-medium">{errors.confirmPassword.message}</p>
            )}
          </div>
        </div>

        {/* Submit button */}
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full py-3.5 rounded-2xl bg-brand-navy hover:bg-brand-navy/95 text-white font-bold text-sm shadow-lg hover:shadow-brand-navy/20 transition-all flex items-center justify-center cursor-pointer"
        >
          {isSubmitting ? (
            <>
              <Loader className="animate-spin h-5 w-5 mr-2" />
              Đang tạo tài khoản...
            </>
          ) : (
            'Đăng ký tài khoản'
          )}
        </button>
      </form>

      {/* Login Redirect */}
      <div className="text-center pt-2">
        <p className="text-sm text-slate-500">
          Đã có tài khoản?{' '}
          <Link to="/login" className="font-bold text-brand-blue hover:underline">
            Đăng nhập ngay
          </Link>
        </p>
      </div>
    </div>
  );
};
