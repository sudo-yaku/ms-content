import { Chance } from "chance";

const chance = new Chance();

export class TridionFieldsMockUtility {

    /**
     * a helper utility to generate a random publicationId
     */
    public static publicationId(): number {
        return chance.integer({ min: 1, max: 100_000 });
    }

    /**
     * a helper utility to get a micrositeName
     */
    public static micrositeName(): string {
        return chance.string();
    }

    /**
     * a helper utility to get a microsite domain
     */
    public static micrositeDomain(): string {
        return chance.domain();
    }

    /**
     * a helper utility to get a template id
     */
    public static templateId(): number {
        return chance.integer();
    }
}
