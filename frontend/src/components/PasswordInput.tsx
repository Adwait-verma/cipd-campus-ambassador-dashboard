"use client";

import { useState, type InputHTMLAttributes } from "react";

export default function PasswordInput(props: InputHTMLAttributes<HTMLInputElement>) {
  const [visible, setVisible] = useState(false);
  return <div className="relative">
    <input {...props} type={visible ? "text" : "password"} className={`${props.className ?? ""} pr-20`} />
    <button type="button" aria-label={visible ? "Hide password" : "Show password"} aria-pressed={visible}
      onClick={() => setVisible(value => !value)}
      className="absolute right-3 top-1/2 mt-1 -translate-y-1/2 rounded px-2 py-1 text-sm font-semibold text-[#238C89] focus-visible:outline-2">
      {visible ? "Hide" : "Show"}
    </button>
  </div>;
}
