import { TransformObject } from "@udx-node/transform-decorators";
import { Exclude, Expose, Type } from "class-transformer";
import { TransformGroupEnum } from "../../enums/transform-group.enum";
import { TridionFieldLogicModel } from "./tridion-field.logic.model";

@Exclude()
export class TridionFieldsLogicModel {
    @Expose()
    @TransformObject("Resource", () => TridionFieldLogicModel, undefined, [TransformGroupEnum.FROM_TRIDION])
    @Type(() => TridionFieldLogicModel)
    public resource?: TridionFieldLogicModel;
}
