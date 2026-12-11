import { Exclude, Expose } from "class-transformer";

/**
 * Schema descriptor on a Tridion Component.
 *
 */
@Exclude()
export class TridionRawComponentSchemaLogicModel {
    @Expose()
    public RootElementName?: string;

    @Expose()
    public Id?: string;

    @Expose()
    public Title?: string;
}
