SELECT
  `pop`.`User`.`id` AS `userId`,
  `pop`.`User`.`wallet` AS `wallet`,
  `pop`.`UserProfile`.`name` AS `name`,
  IFNULL(`sw`.`totalSolWon`, 0) AS `amount`,
  IFNULL(`sw`.`createdAt`, `pop`.`User`.`createdAt`) AS `createdAt`
FROM
  (
    (
      `pop`.`User`
      LEFT JOIN (
        SELECT
          `pop`.`Credit`.`userId` AS `userId`,
          sum(`pop`.`Credit`.`amount`) AS `totalSolWon`,
          `pop`.`Credit`.`createdAt` AS `createdAt`
        FROM
          `pop`.`Credit`
        WHERE
          `pop`.`Credit`.`type` = 'winning'
          AND `pop`.`Credit`.`createdAt` >= CURRENT_TIMESTAMP() - INTERVAL 7 DAY
        GROUP BY
          `pop`.`Credit`.`userId`
      ) `sw` ON(`sw`.`userId` = `pop`.`User`.`id`)
    )
    LEFT JOIN `pop`.`UserProfile` ON(`pop`.`User`.`id` = `pop`.`UserProfile`.`userId`)
  )