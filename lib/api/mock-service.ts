import type { Bill, Member, Plot } from "@/types";

// TODO(api): Replace local demo mutations with authenticated API calls when a backend is available.
export const demoService = {
  async createMember(member: Member): Promise<Member> {
    return member;
  },
  async allocatePlot(plot: Plot): Promise<Plot> {
    return plot;
  },
  async recordPayment(bill: Bill): Promise<Bill> {
    return bill;
  },
};
