SELECT
  `pop`.`user`.`id` AS `userId`,
  `pop`.`user`.`wallet` AS `wallet`,
  `pop`.`userprofile`.`name` AS `name`,
  IFNULL(`bb`.`balloonsBought`, 0) AS `amount`,
  IFNULL(`bb`.`createdAt`, `pop`.`user`.`createdAt`) AS `createdAt`
FROM
  (
    (
      `pop`.`user`
      LEFT JOIN (
        SELECT
          `pop`.`gameplay`.`userId` AS `userId`,
          sum(`pop`.`gameplay`.`balloonsBought`) AS `balloonsBought`,
          `pop`.`game`.`createdAt` AS `createdAt`
        FROM
          (
            `pop`.`gameplay`
            LEFT JOIN `pop`.`game` ON(`pop`.`gameplay`.`gameId` = `pop`.`game`.`id`)
          )
        WHERE
          `pop`.`game`.`createdAt` >= CURRENT_TIMESTAMP() - INTERVAL 7 DAY
        GROUP BY
          `pop`.`gameplay`.`userId`
      ) `bb` ON(`bb`.`userId` = `pop`.`user`.`id`)
    )
    LEFT JOIN `pop`.`userprofile` ON(`pop`.`user`.`id` = `pop`.`userprofile`.`userId`)
  )