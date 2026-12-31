"use client";

import { createContext, type ReactNode, useContext, useState } from "react";

const AutoLoginContext = createContext({ enabled: false, disable: () => {} });

// 루트 레이아웃은 화면 이동 시 재사용된다. 로그아웃·탈퇴 시 서버 쿠키와 함께 현재 탭도 차단한다.
export function KakaoAutoLoginProvider({
  allowed,
  children,
}: {
  allowed: boolean;
  children: ReactNode;
}) {
  const [disabled, setDisabled] = useState(false);
  return (
    <AutoLoginContext.Provider
      value={{ enabled: allowed && !disabled, disable: () => setDisabled(true) }}
    >
      {children}
    </AutoLoginContext.Provider>
  );
}

export function useKakaoAutoLogin() {
  return useContext(AutoLoginContext);
}
