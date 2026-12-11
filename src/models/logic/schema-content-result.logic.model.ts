import { TransformObjectArray } from "@udx-node/transform-decorators";
import { Exclude, Expose, Type } from "class-transformer";
import { TransformGroupEnum } from "../../enums/transform-group.enum";
import { TridionFlattenedFieldsLogicModel } from "./tridion-flattened-fields.logic.model";

/**
 * The flattened schema content items, and the resolved language they were found in,
 * for a single `getContentBySchema` service call.
 */
@Exclude()
export class SchemaContentResultLogicModel {
    @Expose()
    public id: string;

    @Expose()
    public schema: string;

    @Expose()
    @Type(() => TridionFlattenedFieldsLogicModel)
    @TransformObjectArray("data", () => TridionFlattenedFieldsLogicModel, [], [TransformGroupEnum.FROM_TRIDION])
    public data: TridionFlattenedFieldsLogicModel[];

    @Expose()
    public language?: string;
}
