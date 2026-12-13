import Form from "next/form";
import listStyles from "@/styles/apps/(main)/question/page.module.css";

// 검색창 (질문 목록과 같은 모양) — 검색하면 keep에 담긴 다른 조건은 유지하고 1페이지부터
export const AdminSearch = ({
  action,
  name = "keyword",
  value,
  placeholder,
  keep = {},
}: {
  action: string;
  name?: string;
  value: string;
  placeholder: string;
  keep?: Record<string, string | undefined>;
}) => (
  <Form action={action} className={listStyles.search}>
    <input
      key={value}
      type="search"
      name={name}
      defaultValue={value}
      className={listStyles.searchInput}
      placeholder={placeholder}
      aria-label={placeholder}
    />
    <button type="submit" className={listStyles.searchIcon} aria-label="검색" />
    {Object.entries(keep).map(
      ([k, v]) => v && <input key={k} type="hidden" name={k} value={v} />,
    )}
  </Form>
);
