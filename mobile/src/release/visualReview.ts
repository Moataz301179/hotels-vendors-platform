/**
 * The no-auth visual review gallery is a local authoring tool, never a
 * production entry point. Both the dev flag and the process flag must agree.
 */
export type VisualReviewInput = {
  isDev: boolean;
  flag: string | undefined;
};

export function visualReviewEnabled({ isDev, flag }: VisualReviewInput): boolean {
  return isDev && flag === "1";
}
