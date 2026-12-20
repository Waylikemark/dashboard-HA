import { forwardRef } from "react";
// The basic glass surface (Liquid Glass). All glass elements build on this.
// as: which HTML element ("div", "button", "nav"…); strong: less transparent.
export default forwardRef(function Glass({ as: Tag = "div", strong = false, className = "", children, ...rest }, ref) {
  return (
    <Tag ref={ref} className={`glass ${strong ? "glass-strong" : ""} ${className}`} {...rest}>
      {children}
    </Tag>
  );
});
