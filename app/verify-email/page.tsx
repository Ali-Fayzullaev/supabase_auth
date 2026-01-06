// app/verify-email/page.tsx
"use client";

import { useState, useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

export default function VerifyEmailPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams.get("email") || "";

  // 6 полей для 6-значного кода
  const [code, setCode] = useState(["", "", "", "", "", ""]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [countdown, setCountdown] = useState(60);
  const [canResend, setCanResend] = useState(false);

  // Refs для автофокуса на поля ввода
  const inputRefs = [
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
  ];

  // Таймер для повторной отправки
  useEffect(() => {
    if (countdown > 0 && !canResend) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    } else if (countdown === 0) {
      setCanResend(true);
    }
  }, [countdown, canResend]);

  // Обработка изменения цифры
  const handleCodeChange = (index: number, value: string) => {
    // Очищаем от всего кроме цифр
    const digit = value.replace(/[^0-9]/g, "");

    const newCode = [...code];
    
    // Если поле очищается (пустая строка)
    if (value === "") {
      newCode[index] = "";
      setCode(newCode);
      return;
    }

    // Если введена цифра
    if (digit) {
      newCode[index] = digit.slice(-1); // Берём только последнюю цифру
      setCode(newCode);

      // Автопереход к следующему полю
      if (index < 5) {
        inputRefs[index + 1].current?.focus();
      }
    }
  };

  // Обработка Backspace и других клавиш
  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace") {
      const newCode = [...code];
      
      // Если текущее поле не пустое - очищаем его
      if (code[index]) {
        newCode[index] = "";
        setCode(newCode);
      } 
      // Если текущее поле пустое и не первое - переходим к предыдущему
      else if (index > 0) {
        newCode[index - 1] = "";
        setCode(newCode);
        inputRefs[index - 1].current?.focus();
      }
    }
    // Обработка стрелок для навигации
    else if (e.key === "ArrowLeft" && index > 0) {
      e.preventDefault();
      inputRefs[index - 1].current?.focus();
    }
    else if (e.key === "ArrowRight" && index < 5) {
      e.preventDefault();
      inputRefs[index + 1].current?.focus();
    }
  };

  // Обработка вставки кода (Ctrl+V)
  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData("text").replace(/[^0-9]/g, "");

    if (pastedData.length >= 6) {
      const digits = pastedData.slice(0, 6).split("");
      const newCode = ["", "", "", "", "", ""];
      digits.forEach((digit, i) => {
        if (i < 6) newCode[i] = digit;
      });
      setCode(newCode);

      // Фокус на последнее заполненное поле
      inputRefs[Math.min(digits.length - 1, 5)].current?.focus();
    } else if (pastedData.length > 0) {
      // Если вставлено меньше 6 цифр, вставляем что есть
      const digits = pastedData.split("");
      const newCode = [...code];
      const target = e.target as HTMLInputElement;
      const startIndex = inputRefs.findIndex(ref => ref.current === target);
      
      if (startIndex !== -1) {
        digits.forEach((digit, i) => {
          const index = startIndex + i;
          if (index < 6) newCode[index] = digit;
        });
        setCode(newCode);
        
        // Фокус на следующее поле после вставленных
        const nextIndex = Math.min(startIndex + digits.length, 5);
        inputRefs[nextIndex].current?.focus();
      }
    }
  };

 const handleVerify = async (e: React.FormEvent) => {
  e.preventDefault();
  setLoading(true);
  setMessage('');

  const otp = code.join('');

  if (otp.length !== 6) {
    setMessage('Введите все 6 цифр кода');
    setLoading(false);
    return;
  }

  try {
    // Сначала пробуем как email (для signInWithOtp)
    let { data, error } = await supabase.auth.verifyOtp({
      email,
      token: otp,
      type: 'email'  // для signInWithOtp используется тип 'email'
    });

    // Если не сработало, пробуем как signup
    if (error) {
      const result = await supabase.auth.verifyOtp({
        email,
        token: otp,
        type: 'signup'
      });
      data = result.data;
      error = result.error;
    }

    if (error) {
      // Если токен истек или неверный
      if (error.message.includes('expired') || error.message.includes('invalid')) {
        setMessage('Код недействителен. Запросите новый код.');
        // Очищаем поля и разрешаем повторную отправку
        setCode(['', '', '', '', '', '']);
        setCanResend(true);
        setCountdown(0);
      } else {
        setMessage(`Ошибка: ${error.message}`);
      }
    } else {
      // После успешной верификации OTP пользователь автоматически залогинен!
      // Теперь нужно установить пароль
      const storedPass = sessionStorage.getItem(`temp_pass_${email}`);
      
      if (storedPass) {
        // ВАЖНО: Устанавливаем пароль через updateUser (пользователь уже залогинен после verifyOtp)
        const { error: updateError } = await supabase.auth.updateUser({
          password: storedPass
        });

        if (updateError) {
          // Если пароль уже установлен такой же - это ОК, просто продолжаем
          if (updateError.message.includes('different from the old password') || 
              updateError.message.includes('same as old')) {
            setMessage('✅ Вход выполнен! Перенаправляем...');
            sessionStorage.removeItem(`temp_pass_${email}`);
            sessionStorage.removeItem('signup_email');
            setTimeout(() => router.push('/dashboard'), 1500);
          } else {
            setMessage(`Ошибка установки пароля: ${updateError.message}`);
            console.error('Update password error:', updateError);
          }
        } else {
          // Пароль успешно установлен!
          setMessage('✅ Регистрация завершена! Перенаправляем...');
          // Очищаем временный пароль
          sessionStorage.removeItem(`temp_pass_${email}`);
          sessionStorage.removeItem('signup_email');
          setTimeout(() => router.push('/dashboard'), 1500);
        }
      } else {
        // Нет сохраненного пароля - просто подтвердили email
        setMessage('✅ Email подтверждён! Перенаправляем...');
        setTimeout(() => router.push('/dashboard'), 1500);
      }
    }
  } catch (error: any) {
    setMessage(`Ошибка: ${error.message}`);
  }
  
  setLoading(false);
};
  // Отправка нового кода
  const resendCode = async () => {
    if (!canResend) return;

    setLoading(true);
    setMessage("");

    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser: false,
      },
    });

    if (error) {
      setMessage(`Ошибка: ${error.message}`);
    } else {
      setMessage("✅ Новый код отправлен!");
      setCanResend(false);
      setCountdown(60);
      // Очищаем поля
      setCode(["", "", "", "", "", ""]);
      // Фокус на первое поле
      inputRefs[0].current?.focus();
    }

    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full space-y-8 p-8 bg-white rounded-lg shadow">
        <div className="text-center">
          <h2 className="text-3xl font-bold">Подтверждение Email</h2>
          <p className="mt-2 text-gray-600">Мы отправили 6-значный код на</p>
          <p className="font-semibold text-lg">{email}</p>
          <p className="text-sm text-gray-500 mt-2">Введите код из письма</p>
        </div>

        <form
          onSubmit={handleVerify}
          className="space-y-6"
          onPaste={handlePaste}
        >
          <div className="flex justify-center space-x-3">
            {code.map((digit, index) => (
              <input
                key={index}
                ref={inputRefs[index]}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={1}
                value={digit}
                onChange={(e) => handleCodeChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                className="w-14 h-14 text-center text-2xl font-bold border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none transition"
                disabled={loading}
                autoFocus={index === 0}
              />
            ))}
          </div>

          <button
            type="submit"
            disabled={loading || code.join("").length !== 6}
            className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition"
          >
            {loading ? "Проверка..." : "Подтвердить Email"}
          </button>
        </form>

        <div className="text-center">
          <button
            onClick={resendCode}
            disabled={!canResend || loading}
            className={`text-sm font-medium ${
              canResend ? "text-blue-600 hover:text-blue-500" : "text-gray-400"
            } transition`}
          >
            {canResend
              ? "Отправить новый код"
              : `Повторная отправка через ${countdown}с`}
          </button>
        </div>

        {message && (
          <div
            className={`p-4 rounded-lg ${
              message.includes("✅")
                ? "bg-green-50 text-green-800 border border-green-200"
                : "bg-red-50 text-red-800 border border-red-200"
            }`}
          >
            <div className="flex items-center">
              <span className="mr-2">{message.includes("✅") ? "✓" : "⚠"}</span>
              <span>{message}</span>
            </div>
          </div>
        )}

        <div className="text-center text-sm text-gray-600 space-y-2">
          <p className="font-medium">В письме ищите:</p>
          <p>
            • 6-значный код (например:{" "}
            <code className="bg-gray-100 px-2 py-1 rounded">123456</code>)
          </p>
          <p>• Или ссылку "Confirm your mail" (нажмите на неё)</p>
          <p>• Проверьте папку "Спам"</p>
        </div>
      </div>
    </div>
  );
}
