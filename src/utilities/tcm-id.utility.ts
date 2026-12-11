/**
 * Utility for parsing Tridion TCM URIs.
 */
export class TcmIdUtility {
    /**
     * Matches a Tridion tcm id and captures its numeric item id, e.g. "tcm:58-23965-32" -> "23965".
     *
     * Expected format: "tcm:<publicationId>-<itemId>-<itemType>" (item type is optional in some payloads).
     */
    private static readonly TCM_ID_PATTERN = /^tcm:\d+-(\d+)(?:-\d+)?$/;

    /**
     * Parses the numeric item id out of a Tridion tcm id.
     *
     * @param tcmId the full tcm id string
     * @returns the numeric item id, or undefined when the id is missing or unrecognized
     */
    public static parseItemId(tcmId?: string): number | undefined {
        if (!tcmId) {
            return undefined;
        }

        const match = this.TCM_ID_PATTERN.exec(tcmId);
        return match ? Number(match[1]) : undefined;
    }
}
