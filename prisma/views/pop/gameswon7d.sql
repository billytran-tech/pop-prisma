SELECT
  `pop`.`User`.`id` AS `userId`,
  `pop`.`User`.`wallet` AS `wallet`,
  `pop`.`UserProfile`.`name` AS `name`,
  IFNULL(`gw`.`gamesWon`, 0) AS `amount`,
  IFNULL(`gw`.`createdAt`, `pop`.`User`.`createdAt`) AS `createdAt`
FROM
  (
    (
      `pop`.`User`
      LEFT JOIN (
        SELECT
          `pop`.`Credit`.`userId` AS `userId`,
          count(0) AS `gamesWon`,
          `pop`.`Credit`.`createdAt` AS `createdAt`
        FROM
          `pop`.`Credit`
        WHERE
          `pop`.`Credit`.`type` = 'winning'
          AND `pop`.`Credit`.`createdAt` >= CURRENT_TIMESTAMP() - INTERVAL 7 DAY
        GROUP BY
          `pop`.`Credit`.`userId`
      ) `gw` ON(`gw`.`userId` = `pop`.`User`.`id`)
    )
    LEFT JOIN `pop`.`UserProfile` ON(`pop`.`User`.`id` = `pop`.`UserProfile`.`userId`)
  )