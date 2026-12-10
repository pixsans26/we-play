import React from "react";
import Svg, { Path } from "react-native-svg";

interface GoogleLogoProps {
  size?: number;
}

/**
 * Official 4-color Google "G" logo using react-native-svg.
 */
export function GoogleLogo({ size = 20 }: GoogleLogoProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        fill="#4285F4"
        d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97z"
      />
      <Path
        fill="#34A853"
        d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.22 1.18-3.25 0-6-2.19-6.98-5.14H1.01v3.14C3.03 21.18 7.21 24 12 24z"
      />
      <Path
        fill="#FBBC05"
        d="M5.02 14.03c-.25-.74-.39-1.53-.39-2.34s.14-1.6.39-2.34V6.21H1.01C.37 7.49 0 8.95 0 10.5s.37 3.01 1.01 4.29l4.01-3.14v.38z"
      />
      <Path
        fill="#EA4335"
        d="M12 4.75c1.79 0 3.4.62 4.67 1.83l3.5-3.5C18.07 1.19 15.3 0 12 0 7.21 0 3.03 2.82 1.01 6.91l4.01 3.14C6 6.94 8.75 4.75 12 4.75z"
      />
    </Svg>
  );
}
