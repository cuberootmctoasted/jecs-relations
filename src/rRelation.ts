import { Entity, Id, pair } from "@rbxts/jecs";
import { world } from "./world";
import { REntity } from "./rEntity";

type Relation = Map<string, Entity>;

export class RRelation<T = unknown> {
	public static rRelations: RRelation[] = [];

	private static isRelation: Entity = world.component();

	private tag: Entity;
	private component: Entity<T>;
	private fieldTags: Map<string, Entity> = new Map();
	private fieldREntities: Map<string, REntity> = new Map();

	constructor(fieldREntities: Map<string, REntity>) {
		this.tag = world.component();
		this.component = world.component<T>();
		this.fieldREntities = fieldREntities;
		fieldREntities.forEach((_, field) => {
			this.fieldTags.set(field, world.component());
		});
		RRelation.rRelations.push(this);
	}

	public contains(relationId: Entity): boolean {
		return world.has(relationId, this.tag);
	}

	public spawn(relation: Relation, state: T): Entity {
		relation.forEach((target, field) => {
			assert(this.fieldTags.has(field));
			assert(!world.has(target, RRelation.isRelation));
			assert(this.fieldREntities.get(field)!.contains(target));
		});
		this.fieldTags.forEach((_, field) => {
			assert(relation.has(field));
		});
		const relationId = world.entity();
		world.add(relationId, RRelation.isRelation);
		world.add(relationId, this.tag);
		relation.forEach((target, field) => {
			const fieldTag = this.fieldTags.get(field)!;
			world.add(relationId, pair(fieldTag, target));
		});
		world.set(relationId, this.component, state);
		return relationId;
	}

	public despawn(relationId: Entity): void {
		assert(this.contains(relationId));
		world.delete(relationId);
	}

	public getRelation(relationId: Entity): Relation {
		assert(this.contains(relationId));
		const relation: Relation = new Map();
		this.fieldTags.forEach((fieldTag) => {
			assert(world.target(relationId, fieldTag, 0) !== undefined);
			assert(world.target(relationId, fieldTag, 1) === undefined);
		});
		this.fieldTags.forEach((fieldTag, field) => {
			relation.set(field, world.target(relationId, fieldTag)!);
		});
		return relation;
	}

	public setRelation(relationId: Entity, relation: Relation) {
		relation.forEach((target, field) => {
			assert(this.fieldTags.has(field));
			assert(!world.has(target, RRelation.isRelation));
			assert(this.fieldREntities.get(field)!.contains(target));
		});
		this.fieldTags.forEach((fieldTag, field) => {
			assert(world.target(relationId, fieldTag, 0) !== undefined);
			assert(world.target(relationId, fieldTag, 1) === undefined);
			assert(relation.has(field));
		});
		relation.forEach((target, field) => {
			const fieldTag = this.fieldTags.get(field)!;
			world.remove(relationId, pair(fieldTag, world.target(relationId, fieldTag)!));
			world.add(relationId, pair(fieldTag, target));
		});
	}

	public getState(relationId: Entity): T {
		assert(this.contains(relationId));
		return world.get(relationId, this.component) as T;
	}

	public setState(relationId: Entity, state: T) {
		assert(this.contains(relationId));
		world.set(relationId, this.component, state);
	}

	public query(partialRelation: Relation): Entity[] {
		partialRelation.forEach((_, field) => {
			assert(this.fieldTags.has(field));
		});
		const jecsQuery: Id[] = [];
		partialRelation.forEach((target, field) => {
			const fieldTag = this.fieldTags.get(field)!;
			jecsQuery.push(pair(fieldTag, target));
		});
		const relationIds: Entity[] = [];
		for (const [relationId] of world.query(...jecsQuery)) {
			relationIds.push(relationId);
		}
		return relationIds;
	}

	public queryMentionsOf(entityId: Entity): Entity[] {
		const relationIds: Entity[] = [];
		this.fieldTags.forEach((fieldTag) => {
			for (const [relationId] of world.query(pair(fieldTag, entityId))) {
				relationIds.push(relationId);
			}
		});
		return relationIds;
	}
}
