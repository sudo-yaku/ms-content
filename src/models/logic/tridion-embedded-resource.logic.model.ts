import { TransformObject } from "@udx-node/transform-decorators";
import { Exclude, Expose, Type } from "class-transformer";
import { TransformGroupEnum } from "../../enums/transform-group.enum";
import { TridionFieldLogicModel } from "./tridion-field.logic.model";

@Exclude()
export class TridionEmbeddedResourceLogicModel {
    @Expose()
    @TransformObject("Key", () => TridionFieldLogicModel, undefined, [TransformGroupEnum.FROM_TRIDION])
    @Type(() => TridionFieldLogicModel)
    public key?: TridionFieldLogicModel;

    @Expose()
    @TransformObject("Value", () => TridionFieldLogicModel, undefined, [TransformGroupEnum.FROM_TRIDION])
    @Type(() => TridionFieldLogicModel)
    public value?: TridionFieldLogicModel;
}
