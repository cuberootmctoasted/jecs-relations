import { Entity, pair } from "@rbxts/jecs";
import { world } from "./world";
import { RRelation } from "./rRelation";

export class REntity<T = unknown> {
	public static rEntities: REntity[] = [];

	private static isEntity: Entity = world.component();

	private static strongOf: Entity = world.component();
	private static weakOf: Entity = world.component();

	private tag: Entity;
	private component: Entity<T>;
	private strongREntities: REntity[];

	constructor(...strongREntities: REntity[]) {
		this.tag = world.component();
		this.component = world.component<T>();
		this.strongREntities = strongREntities;
		REntity.rEntities.push(this);
	}

	public contains(entityId: Entity): boolean {
		return world.has(entityId, this.tag);
	}

	public spawn(state: T, ...strongs: Entity[]): Entity {
		assert(this.strongREntities.size() === strongs.size());
		strongs.forEach((owner) => {
			assert(world.has(owner, REntity.isEntity));
		});
		const entityId = world.entity();
		world.add(entityId, REntity.isEntity);
		world.add(entityId, this.tag);
		strongs.forEach((strong) => {
			world.add(entityId, pair(REntity.weakOf, strong));
			world.add(strong, pair(REntity.strongOf, entityId));
		});
		world.set(entityId, this.component, state);
		return entityId;
	}

	public despawn(entityId: Entity): void {
		assert(world.has(entityId, this.tag));
		RRelation.rRelations.forEach((rRelation) => {
			rRelation.queryMentionsOf(entityId).forEach((id) => {
				rRelation.despawn(id);
			});
		});
		REntity.rEntities.forEach((rEntity) => {
			rEntity.queryWeakOf(entityId).forEach((weak) => {
				rEntity.despawn(weak);
			});
		});
		world.delete(entityId);
	}

	public get(entityId: Entity): T {
		assert(world.has(entityId, this.tag));
		return world.get(entityId, this.tag) as T;
	}

	public set(entityId: Entity, state: T) {
		assert(world.has(entityId, this.tag));
		world.set(entityId, this.tag, state);
	}

	public query(): Entity[] {
		const entityIds: Entity[] = [];
		for (const [entityId] of world.query(this.tag)) {
			entityIds.push(entityId);
		}
		return entityIds;
	}

	public queryStrongOf(weak: Entity): Entity[] {
		const entityIds: Entity[] = [];
		for (const [entityId] of world.query(pair(REntity.strongOf, weak))) {
			entityIds.push(entityId);
		}
		return entityIds;
	}

	public queryWeakOf(strong: Entity): Entity[] {
		const entityIds: Entity[] = [];
		for (const [entityId] of world.query(pair(REntity.weakOf, strong))) {
			entityIds.push(entityId);
		}
		return entityIds;
	}
}
